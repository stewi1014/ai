/**
 * Batch Subagent Tool
 *
 * Reads files and delegates them to a subagent for processing.
 * Files are automatically split across subagent invocations based on batch_size.
 * The caller provides a task and list of files — the tool handles the rest.
 *
 * This is ideal for:
 * - Reading many files and summarizing each (building an index)
 * - Running independent analyses that benefit from a different model
 * - Avoiding model-switching overhead on single-model backends
 *
 * Agents are discovered from ~/.pi/agent/agents/*.md (same as the subagent extension).
 *
 * Structure:
 *   agents.ts   — discovers agents from extension/ and user agents/ dirs (reads frontmatter)
 *   files.ts    — reads file contents and splits them into batches by content size
 *   lock.ts     — serialization lock for single-model backends (e.g. llama.cpp)
 *   process.ts  — resolves pi CLI invocation and extracts final output from messages
 *   runner.ts   — spawns subagent processes and streams JSONL events
 *   types.ts    — shared interfaces (AgentConfig, TaskResult, BatchDetails)
 */

import type { Message } from "@mariozechner/pi-ai";
import { type ExtensionAPI, getMarkdownTheme } from "@mariozechner/pi-coding-agent";
import { Container, Markdown, Spacer, Text } from "@mariozechner/pi-tui";
import { Type } from "typebox";
import { discoverAgents } from "./agents.js";
import { acquireBatchLock } from "./lock.js";
import { readFileContents, splitFilesIntoBatches } from "./files.js";
import { runAgent } from "./runner.js";
import { MAX_CONTENT_SIZE, type AgentConfig, type BatchDetails, type TaskResult } from "./types.js";

// ---------------------------------------------------------------------------
// Task parameter guidance extraction
// ---------------------------------------------------------------------------

/**
 * Extracts task parameter guidance from an agent's frontmatter.
 */
function extractTaskGuidance(agent: AgentConfig): string | null {
    if (!agent.guidance) return null;
    return `### Task parameter guidance\n\n${agent.guidance.trim()}`;
}

// ---------------------------------------------------------------------------
// Extension
// ---------------------------------------------------------------------------

export default function (pi: ExtensionAPI) {
    let agentsInjected = false;

    pi.on("before_agent_start", (event) => {
        if (agentsInjected) return;
        if (event.systemPrompt.includes("## Available Agents")) return;

        const agents = discoverAgents();
        if (agents.length === 0) return;

        const agentList = agents
            .map(
                (a) =>
                    `- **${a.name}**: ${a.description}${a.model ? ` (model: ${a.model})` : ""}${a.thinking ? ` (thinking: ${a.thinking})` : ""}${a.tools ? ` (tools: ${a.tools.join(", ")})` : ""}${a.timeout ? ` (timeout: ${a.timeout}ms)` : ""}${a.batch_size ? ` (batch_size: ${a.batch_size} bytes)` : ""}`,
            )
            .join("\n");

        // Extract task parameter guidance (detail levels, output format) from each agent
        const guidanceMap = new Map<string, string>();
        for (const agent of agents) {
            const guidance = extractTaskGuidance(agent);
            if (guidance) guidanceMap.set(agent.name, guidance);
        }

        const agentSection = `## Available Agents\n\n${agentList}\n\nWhen using batch_subagent, specify the agent name from the list above. The tool will automatically split your files across subagents based on batch_size.`;

        // Append task guidance for agents that define detail levels or output format
        let appendage = `\n\n${agentSection}`;
        for (const [name, guidance] of guidanceMap) {
            appendage += `\n\n## Task Guidance: ${name}\n\n${guidance}`;
        }

        return {
            systemPrompt: `${event.systemPrompt}${appendage}`,
        };
    });

    pi.registerTool({
        name: "batch_subagent",
        label: "Batch Subagent",
        description:
            "Run subagents for delegating tasks to, such as quickly parsing many files. " +
            "Provide a task and list of files to the agent; the tool reads file contents and provides them to the subagent for processing. " +
            "If a large number of files is supplied, they may be split over multiple subagents. " +
            "Subagents are configured in the extension's agents/ directory and ~/.pi/agent/agents/*.md. ",
        promptSnippet: "Read files and delegate to subagent(s)",
        promptGuidelines: [
            "batch_subagent: provide all files in the files array. ",
            "batch_subagent: the tool splits files by content size (batch_size), not by count.",
            "batch_subagent: if files exceed batch_size, they are split across multiple subagent invocations.",
            "batch_subagent: be aware that large file lists may be split into multiple subagent runs based on content size, not by count.",
        ],
        parameters: Type.Object({
            agent: Type.String({ description: "Agent to use." }),
            cwd: Type.Optional(Type.String({ description: "Working directory." })),
            task: Type.String({ description: "Instruction passed to the agent. Neccecity and relevency is subagent-dependent." }),
            files: Type.Array(Type.String(), {
                description: "Array of file paths to read and provide to the subagent. File path is relative to the supplied working directory.",
            }),
            timeout: Type.Optional(Type.Number({ description: "Timeout in milliseconds. Only supply if you have a specific need." })),
        }),

        async execute(_toolCallId, params, signal, _onUpdate, ctx) {
            const release = await acquireBatchLock();
            try {
                const { task, files, agent: agentName, timeout, cwd } = params;

                if (!task || !files || files.length === 0) {
                    return {
                        content: [{ type: "text", text: "No task or files provided." }],
                        details: { results: [] } as BatchDetails,
                    };
                }

                const agents = discoverAgents();

                // Resolve agent
                const agent = agents.find((a) => a.name === agentName);
                if (!agent) {
                    const available = agents.map((a) => `"${a.name}"`).join(", ") || "none";
                    return {
                        content: [
                            {
                                type: "text",
                                text: `Unknown agent: "${agentName}"\n\nAvailable agents: ${available}`,
                            },
                        ],
                        details: { results: [] } as BatchDetails,
                    };
                }

                // Resolve effective timeout: call-level > agent-level
                const effectiveTimeout = timeout ?? agent.timeout;

                // Resolve effective batch_size: agent frontmatter > default
                const effectiveBatchSize = agent.batch_size ?? MAX_CONTENT_SIZE;

                const effectiveCwd = cwd ?? ctx.cwd;

                // Split files into batches based on content size
                const batches = splitFilesIntoBatches(files, effectiveCwd, effectiveBatchSize, task);

                if (batches.length === 0) {
                    return {
                        content: [{ type: "text", text: "No valid files to process." }],
                        details: { results: [] } as BatchDetails,
                    };
                }

                // Check for oversized batches (single file or group exceeds limit)
                for (const batch of batches) {
                    if (batch.fileContents.length > MAX_CONTENT_SIZE) {
                        const fileCount = batch.files.length;
                        const sizeKB = Math.round(batch.fileContents.length / 1024);
                        return {
                            content: [
                                {
                                    type: "text",
                                    text: `Batch content too large (${sizeKB} KB, limit: ${MAX_CONTENT_SIZE / 1024} KB) for ${fileCount} file(s).\n\nReduce the number of files per batch or use the read tool for individual files.`,
                                },
                            ],
                            details: { results: [] } as BatchDetails,
                        };
                    }
                }

                // Run agents sequentially so timeouts apply to actual execution time
                // (important for single-model providers where queued processes don't start until prior ones finish)
                const results: TaskResult[] = [];
                for (const batch of batches) {
                    const result = await runAgent(ctx.cwd, agent, task, cwd, batch.fileContents, signal, effectiveTimeout);
                    result.files = batch.files;
                    results.push(result);
                }

                // Build consolidated output
                const successCount = results.filter((r) => r.exitCode === 0).length;
                const lines: string[] = [];
                lines.push(`## Batch Results: ${successCount}/${results.length} succeeded (${files.length} files across ${results.length} subagent(s))`);
                lines.push("");

                for (const r of results) {
                    const status = r.exitCode === 0 ? "✓" : "✗";
                    lines.push(`### ${status} ${r.agent}`);
                    lines.push("");
                    lines.push(`**Task:** ${r.task}`);
                    if (r.files && r.files.length > 0) {
                        lines.push(`**Files (${r.files.length}):** ${r.files.join(", ")}`);
                    }
                    lines.push("");
                    if (r.turns) {
                        lines.push(`*${r.turns} turn${r.turns > 1 ? "s" : ""}, ↑${r.tokensIn} ↓${r.tokensOut}${r.model ? `, ${r.model}` : ""}*`);
                        lines.push("");
                    }
                    if (r.exitCode !== 0) {
                        lines.push(`**Error:** ${r.stderr || "Unknown error"}`);
                    } else if (r.output) {
                        lines.push(r.output);
                    } else {
                        lines.push("*(no output)*");
                    }
                    lines.push("");
                }

                return {
                    content: [{ type: "text", text: lines.join("\n") }],
                    details: { results } as BatchDetails,
                };
            } finally {
                release();
            }
        },

        renderCall(args, theme) {
            const files = args.files || [];
            const task = args.task || "";
            const agent = args.agent || "";
            const timeout = args.timeout ? `${args.timeout}ms` : "";
            let text = theme.fg("toolTitle", theme.bold("batch_subagent ")) + theme.fg("accent", `${files.length} file${files.length !== 1 ? "s" : ""}`);
            if (agent) text += theme.fg("dim", ` ${agent}`);
            if (timeout) text += theme.fg("dim", ` ⏱${timeout}`);
            const taskPreview = task.length > 60 ? `${task.slice(0, 60)}...` : task;
            text += `\n  ${theme.fg("dim", taskPreview)}`;
            for (const fp of files.slice(0, 5)) {
                text += `\n  ${theme.fg("muted", fp)}`;
            }
            if (files.length > 5) {
                text += `\n  ${theme.fg("muted", `... +${files.length - 5} more`)}`;
            }
            return new Text(text, 0, 0);
        },

        renderResult(result, { expanded }, theme) {
            const details = result.details as BatchDetails | undefined;
            if (!details || details.results.length === 0) {
                const text = result.content[0];
                return new Text(text?.type === "text" ? text.text : "(no output)", 0, 0);
            }

            const results = details.results;
            const successCount = results.filter((r) => r.exitCode === 0).length;
            const failCount = results.length - successCount;

            const icon =
                failCount === 0
                    ? theme.fg("success", "✓")
                    : successCount === 0
                        ? theme.fg("error", "✗")
                        : theme.fg("warning", "◐");

            if (expanded) {
                const mdTheme = getMarkdownTheme();
                const container = new Container();

                container.addChild(
                    new Text(
                        `${icon} ${theme.fg("toolTitle", theme.bold("batch_subagent "))}${theme.fg("accent", `${successCount}/${results.length} succeeded`)}`,
                        0,
                        0,
                    ),
                );

                for (const r of results) {
                    const rIcon = r.exitCode === 0 ? theme.fg("success", "✓") : theme.fg("error", "✗");
                    container.addChild(new Spacer(1));
                    container.addChild(
                        new Text(`${theme.fg("muted", "─── ") + theme.fg("accent", r.agent)} ${rIcon}`, 0, 0),
                    );
                    container.addChild(new Text(theme.fg("muted", "Task: ") + theme.fg("dim", r.task), 0, 0));

                    if (r.files && r.files.length > 0) {
                        container.addChild(new Text(theme.fg("muted", "Files: ") + theme.fg("dim", r.files.join(", ")), 0, 0));
                    }

                    if (r.turns) {
                        container.addChild(
                            new Text(
                                theme.fg(
                                    "dim",
                                    `${r.turns} turn${r.turns > 1 ? "s" : ""} ↑${r.tokensIn} ↓${r.tokensOut}${r.model ? ` ${r.model}` : ""}`,
                                ),
                                0,
                                0,
                            ),
                        );
                    }

                    if (r.exitCode !== 0) {
                        container.addChild(new Text(theme.fg("error", `Error: ${r.stderr || "Unknown error"}`), 0, 0));
                    } else if (r.output) {
                        container.addChild(new Spacer(1));
                        container.addChild(new Markdown(r.output.trim(), 0, 0, mdTheme));
                    } else {
                        container.addChild(new Text(theme.fg("muted", "(no output)"), 0, 0));
                    }
                }

                // Aggregate usage
                const totalIn = results.reduce((s, r) => s + r.tokensIn, 0);
                const totalOut = results.reduce((s, r) => s + r.tokensOut, 0);
                const totalTurns = results.reduce((s, r) => s + r.turns, 0);
                container.addChild(new Spacer(1));
                container.addChild(
                    new Text(theme.fg("dim", `Total: ${totalTurns} turns ↑${totalIn} ↓${totalOut}`), 0, 0),
                );

                return container;
            }

            // Collapsed view
            let text = `${icon} ${theme.fg("toolTitle", theme.bold("batch_subagent "))}${theme.fg("accent", `${successCount}/${results.length} succeeded`)}`;
            for (const r of results) {
                const rIcon = r.exitCode === 0 ? theme.fg("success", "✓") : theme.fg("error", "✗");
                const preview = r.output ? r.output.split("\n")[0].slice(0, 60) : "";
                const truncated = preview.length === 60 ? "..." : "";
                text += `\n${theme.fg("muted", "  ── ")}${theme.fg("accent", r.agent)} ${rIcon}`;
                if (preview) text += `\n  ${theme.fg("dim", preview + truncated)}`;
                else if (r.exitCode !== 0) text += `\n  ${theme.fg("error", r.stderr.slice(0, 60))}`;
                else text += `\n  ${theme.fg("muted", "(no output)")}`;
            }
            text += `\n${theme.fg("muted", "(Ctrl+O to expand)")}`;
            return new Text(text, 0, 0);
        },
    });
}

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
 */

import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { Message } from "@mariozechner/pi-ai";
import { type ExtensionAPI, getAgentDir, getMarkdownTheme, parseFrontmatter } from "@mariozechner/pi-coding-agent";
import { Container, Markdown, Spacer, Text } from "@mariozechner/pi-tui";
import { Type } from "typebox";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AgentConfig {
    name: string;
    description: string;
    tools?: string[];
    model?: string;
    thinking?: string;
    timeout?: number;
    batch_size?: number;
    systemPrompt: string;
}

interface TaskResult {
    agent: string;
    task: string;
    files: string[];
    exitCode: number;
    output: string;
    stderr: string;
    messages: Message[];
    turns: number;
    tokensIn: number;
    tokensOut: number;
    model?: string;
}

// Maximum total file content size per subagent — prevents E2BIG errors
const MAX_CONTENT_SIZE = 100 * 1024;

interface BatchDetails {
    results: TaskResult[];
}

// ---------------------------------------------------------------------------
// Agent discovery
// ---------------------------------------------------------------------------

function discoverAgents(): AgentConfig[] {
    const agents: AgentConfig[] = [];
    const seen = new Set<string>();

    // Discover from the extension's own agents/ directory
    const extAgentsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "agents");
    discoverFromDir(extAgentsDir, agents, seen);

    // Also discover from the user's global agents/ directory
    discoverFromDir(path.join(getAgentDir(), "agents"), agents, seen);

    return agents;
}

function discoverFromDir(agentsDir: string, agents: AgentConfig[], seen: Set<string>): void {
    if (!fs.existsSync(agentsDir)) return;

    let entries: fs.Dirent[];
    try {
        entries = fs.readdirSync(agentsDir, { withFileTypes: true });
    } catch {
        return;
    }

    for (const entry of entries) {
        if (!entry.name.endsWith(".md")) continue;
        if (!entry.isFile() && !entry.isSymbolicLink()) continue;

        const filePath = path.join(agentsDir, entry.name);
        let content: string;
        try {
            content = fs.readFileSync(filePath, "utf-8");
        } catch {
            continue;
        }

        const { frontmatter, body } = parseFrontmatter<Record<string, string>>(content);
        if (!frontmatter.name || !frontmatter.description) continue;
        if (seen.has(frontmatter.name)) continue;
        seen.add(frontmatter.name);

        const tools = frontmatter.tools
            ?.split(",")
            .map((t: string) => t.trim())
            .filter(Boolean);

        const timeout = frontmatter.timeout
            ? Number(frontmatter.timeout)
            : undefined;

        const thinking = frontmatter.thinking
            ? String(frontmatter.thinking)
            : undefined;

        const batchSize = frontmatter.batch_size
            ? Number(frontmatter.batch_size)
            : undefined;

        agents.push({
            name: frontmatter.name,
            description: frontmatter.description,
            tools: tools && tools.length > 0 ? tools : undefined,
            model: frontmatter.model,
            thinking,
            timeout,
            batch_size: batchSize,
            systemPrompt: body,
        });
    }
}

// ---------------------------------------------------------------------------
// Pi process invocation
// ---------------------------------------------------------------------------

function getPiInvocation(args: string[]): { command: string; spawnArgs: string[] } {
    const currentScript = process.argv[1];
    const isBunVirtualScript = currentScript?.startsWith("/$bunfs/root/");
    if (currentScript && !isBunVirtualScript && fs.existsSync(currentScript)) {
        return { command: process.execPath, spawnArgs: [currentScript, ...args] };
    }

    const execName = path.basename(process.execPath).toLowerCase();
    const isGenericRuntime = /^(node|bun)(\.exe)?$/.test(execName);
    if (!isGenericRuntime) {
        return { command: process.execPath, spawnArgs: args };
    }

    return { command: "pi", spawnArgs: args };
}

function getFinalOutput(messages: Message[]): string {
    for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        if (msg.role === "assistant") {
            for (const part of msg.content) {
                if (part.type === "text") return part.text;
            }
        }
    }
    return "";
}

// ---------------------------------------------------------------------------
// File reading
// ---------------------------------------------------------------------------

function readFileContents(filePaths: string[], cwd: string): string {
    if (!filePaths || filePaths.length === 0) return "";

    const lines: string[] = [];
    for (const fp of filePaths) {
        const resolved = path.isAbsolute(fp) ? fp : path.resolve(cwd, fp);
        try {
            const content = fs.readFileSync(resolved, "utf-8");
            lines.push(`--- BEGIN FILE: ${fp} ---`);
            lines.push(content);
            lines.push(`--- END FILE: ${fp} ---`);
        } catch {
            lines.push(`--- FILE NOT FOUND: ${fp} ---`);
        }
    }
    lines.push("");
    return lines.join("\n");
}

// ---------------------------------------------------------------------------
// File splitting
// ---------------------------------------------------------------------------

function splitFilesIntoBatches(
    filePaths: string[],
    cwd: string,
    batchSize: number,
    globalTask: string,
): Array<{ task: string; fileContents: string; files: string[] }> {
    if (filePaths.length === 0) return [];

    const batches: Array<{ task: string; fileContents: string; files: string[] }> = [];
    let currentBatchFiles: string[] = [];
    let currentBatchSize = 0;

    for (const fp of filePaths) {
        const resolved = path.isAbsolute(fp) ? fp : path.resolve(cwd, fp);
        let contentSize = 0;
        try {
            const content = fs.readFileSync(resolved, "utf-8");
            contentSize = Buffer.byteLength(content, "utf-8");
        } catch {
            contentSize = 0;
        }

        // If adding this file would exceed batch_size and we have files already,
        // start a new batch
        if (currentBatchSize > 0 && currentBatchSize + contentSize > batchSize) {
            const fileContents = readFileContents(currentBatchFiles, cwd);
            batches.push({ task: globalTask, fileContents, files: currentBatchFiles });
            currentBatchFiles = [];
            currentBatchSize = 0;
        }

        currentBatchFiles.push(fp);
        currentBatchSize += contentSize;
    }

    // Flush remaining files
    if (currentBatchFiles.length > 0) {
        const fileContents = readFileContents(currentBatchFiles, cwd);
        batches.push({ task: globalTask, fileContents, files: currentBatchFiles });
    }

    return batches;
}

// ---------------------------------------------------------------------------
// Run a single subagent
// ---------------------------------------------------------------------------

function runAgent(
    defaultCwd: string,
    agent: AgentConfig,
    task: string,
    cwd: string | undefined,
    fileContents: string,
    signal: AbortSignal | undefined,
    timeout: number | undefined,
): Promise<TaskResult> {
    return new Promise<TaskResult>((resolve) => {
        const args: string[] = ["--mode", "json", "-p", "--no-session"];
        const effectiveModel = agent.model;
        if (effectiveModel) args.push("--model", effectiveModel);
        if (agent.thinking) args.push("--thinking", agent.thinking);
        if (agent.tools && agent.tools.length > 0) {
            args.push("--tools", agent.tools.join(","));
        }

        let tmpPromptPath: string | null = null;
        if (agent.systemPrompt.trim()) {
            const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-batch-"));
            const safeName = agent.name.replace(/[^\w.-]+/g, "_");
            tmpPromptPath = path.join(tmpDir, `prompt-${safeName}.md`);
            fs.writeFileSync(tmpPromptPath, agent.systemPrompt, { encoding: "utf-8", mode: 0o600 });
            args.push("--append-system-prompt", tmpPromptPath);
        }

        const prompt = fileContents
            ? `Files:\n\n${fileContents}\nTask: ${task}`
            : `Task: ${task}`;
        args.push(prompt);

        const messages: Message[] = [];
        let turns = 0;
        let tokensIn = 0;
        let tokensOut = 0;
        let model: string | undefined;
        let stderr = "";
        let timedOut = false;

        const cleanup = () => {
            if (tmpPromptPath) {
                try {
                    fs.unlinkSync(tmpPromptPath);
                    const dir = path.dirname(tmpPromptPath);
                    fs.rmdirSync(dir);
                } catch {
                    // ignore cleanup errors
                }
            }
        };

        const killProc = (proc: ReturnType<typeof spawn>) => {
            proc.kill("SIGTERM");
            setTimeout(() => {
                if (!proc.killed) proc.kill("SIGKILL");
            }, 5000);
        };

        const invocation = getPiInvocation(args);
        const proc = spawn(invocation.command, invocation.spawnArgs, {
            cwd: cwd ?? defaultCwd,
            shell: false,
            stdio: ["ignore", "pipe", "pipe"],
        });

        // Per-subagent timeout
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        if (timeout && timeout > 0) {
            timeoutId = setTimeout(() => {
                timedOut = true;
                killProc(proc);
            }, timeout);
        }

        let buffer = "";
        const processLine = (line: string) => {
            if (!line.trim()) return;
            let event: any;
            try {
                event = JSON.parse(line);
            } catch {
                return;
            }

            if (event.type === "message_end" && event.message) {
                const msg = event.message as Message;
                messages.push(msg);
                if (msg.role === "assistant") {
                    turns++;
                    const usage = msg.usage;
                    if (usage) {
                        tokensIn += usage.input || 0;
                        tokensOut += usage.output || 0;
                    }
                    if (!model && msg.model) model = msg.model;
                }
            }

            if (event.type === "tool_result_end" && event.message) {
                messages.push(event.message as Message);
            }
        };

        proc.stdout.on("data", (data) => {
            buffer += data.toString();
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";
            for (const line of lines) processLine(line);
        });

        proc.stderr.on("data", (data) => {
            stderr += data.toString();
        });

        proc.on("close", (code) => {
            if (timeoutId) clearTimeout(timeoutId);
            if (buffer.trim()) processLine(buffer);
            cleanup();
            resolve({
                agent: agent.name,
                task,
                files: [],
                exitCode: code ?? 0,
                output: getFinalOutput(messages),
                stderr: timedOut ? `Subagent timed out after ${timeout}ms` : stderr,
                messages,
                turns,
                tokensIn,
                tokensOut,
                model,
            });
        });

        proc.on("error", () => {
            if (timeoutId) clearTimeout(timeoutId);
            cleanup();
            resolve({
                agent: agent.name,
                task,
                files: [],
                exitCode: 1,
                output: "",
                stderr: "Failed to spawn subagent process",
                messages: [],
                turns: 0,
                tokensIn: 0,
                tokensOut: 0,
            });
        });

        if (signal) {
            const killProcHandler = () => killProc(proc);
            if (signal.aborted) killProcHandler();
            else signal.addEventListener("abort", killProcHandler, { once: true });
        }
    });
}

// ---------------------------------------------------------------------------
// Serialization lock
// ---------------------------------------------------------------------------

// Serializes batch_subagent calls to prevent model conflicts on single-model
// backends like llama.cpp, which only supports one model at a time.
let batchLock: Promise<() => void> = Promise.resolve(() => {}) as Promise<() => void>;

async function acquireBatchLock(): Promise<() => void> {
    const prev = batchLock;
    let release: (() => void) | null = null;
    batchLock = new Promise((resolve) => {
        release = () => resolve();
    });
    await prev;
    return release!;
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

        const agentSection = `## Available Agents\n\n${agentList}\n\nWhen using batch_subagent, specify the agent name from the list above. The tool will automatically split your files across subagents based on batch_size.`;

        return {
            systemPrompt: `${event.systemPrompt}\n\n${agentSection}`,
        };
    });

    pi.registerTool({
        name: "batch_subagent",
        label: "Batch Subagent",
        description:
            "Read files and delegate them to a subagent for processing. " +
            "Provide a task and list of files; the tool reads file contents and " +
            "splits them across one or more subagent invocations based on batch_size. " +
            "Subagents run sequentially so timeouts apply to actual execution time (important for single-model providers). " +
            "The number of subagents is determined automatically — you just provide files. " +
            "Agents are configured in the extension's agents/ directory and ~/.pi/agent/agents/*.md. " +
            "The selected agent is already in your system prompt.",
        promptSnippet: "Read files and delegate to subagent(s)",
        promptGuidelines: [
            "batch_subagent: provide all files in the files array — the tool splits them across subagents automatically.",
            "batch_subagent: the tool splits files by content size (batch_size), not by count.",
            "batch_subagent: if files exceed batch_size, they are split across multiple subagent invocations.",
            "batch_subagent: use the global task for all files; there are no per-subagent overrides.",
            "batch_subagent: be aware that large file lists may be split into multiple subagent runs.",
        ],
        parameters: Type.Object({
            task: Type.String({ description: "Global task instruction applied to all files. E.g. 'Summarize these files' or 'Review for correctness and style.'" }),
            files: Type.Array(Type.String(), {
                description: "Array of file paths to read and process. The tool reads their contents and splits them across subagent invocations based on batch_size.",
            }),
            agent: Type.String({ description: "Agent name to invoke for all subagents. The agent is already configured in your system prompt." }),
            timeout: Type.Optional(Type.Number({ description: "Per-subagent timeout in milliseconds." })),
            cwd: Type.Optional(Type.String({ description: "Working directory for all subagents." })),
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

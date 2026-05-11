/**
 * Batch Subagent Tool
 *
 * Spawns multiple subagent processes in parallel and returns ALL results
 * at once. The parent agent does not attend execution — it simply receives
 * a consolidated result with every subagent's output.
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
	systemPrompt: string;
}

interface TaskResult {
	agent: string;
	task: string;
	exitCode: number;
	output: string;
	stderr: string;
	messages: Message[];
	turns: number;
	tokensIn: number;
	tokensOut: number;
	model?: string;
}

interface BatchDetails {
	results: TaskResult[];
}

// ---------------------------------------------------------------------------
// Agent discovery
// ---------------------------------------------------------------------------

function discoverAgents(): AgentConfig[] {
	const agentsDir = path.join(getAgentDir(), "agents");
	if (!fs.existsSync(agentsDir)) return [];

	const agents: AgentConfig[] = [];
	let entries: fs.Dirent[];
	try {
		entries = fs.readdirSync(agentsDir, { withFileTypes: true });
	} catch {
		return agents;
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

		const tools = frontmatter.tools
			?.split(",")
			.map((t: string) => t.trim())
			.filter(Boolean);

		agents.push({
			name: frontmatter.name,
			description: frontmatter.description,
			tools: tools && tools.length > 0 ? tools : undefined,
			model: frontmatter.model,
			systemPrompt: body,
		});
	}

	return agents;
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
// Run a single subagent
// ---------------------------------------------------------------------------

function runAgent(
	defaultCwd: string,
	agent: AgentConfig,
	task: string,
	cwd: string | undefined,
	signal: AbortSignal | undefined,
): Promise<TaskResult> {
	return new Promise<TaskResult>((resolve) => {
		const args: string[] = ["--mode", "json", "-p", "--no-session"];
		if (agent.model) args.push("--model", agent.model);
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

		args.push(`Task: ${task}`);

		const messages: Message[] = [];
		let turns = 0;
		let tokensIn = 0;
		let tokensOut = 0;
		let model: string | undefined;
		let stderr = "";

		const invocation = getPiInvocation(args);
		const proc = spawn(invocation.command, invocation.spawnArgs, {
			cwd: cwd ?? defaultCwd,
			shell: false,
			stdio: ["ignore", "pipe", "pipe"],
		});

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
			if (buffer.trim()) processLine(buffer);
			if (tmpPromptPath) {
				try {
					fs.unlinkSync(tmpPromptPath);
					const dir = path.dirname(tmpPromptPath);
					fs.rmdirSync(dir);
				} catch {
					// ignore cleanup errors
				}
			}
			resolve({
				agent: agent.name,
				task,
				exitCode: code ?? 0,
				output: getFinalOutput(messages),
				stderr,
				messages,
				turns,
				tokensIn,
				tokensOut,
				model,
			});
		});

		proc.on("error", () => {
			if (tmpPromptPath) {
				try {
					fs.unlinkSync(tmpPromptPath);
					fs.rmdirSync(path.dirname(tmpPromptPath));
				} catch {
					// ignore
				}
			}
			resolve({
				agent: agent.name,
				task,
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
			const killProc = () => {
				proc.kill("SIGTERM");
				setTimeout(() => {
					if (!proc.killed) proc.kill("SIGKILL");
				}, 5000);
			};
			if (signal.aborted) killProc();
			else signal.addEventListener("abort", killProc, { once: true });
		}
	});
}

// ---------------------------------------------------------------------------
// Extension
// ---------------------------------------------------------------------------

const TaskItem = Type.Object({
	agent: Type.String({ description: "Name of the agent to invoke" }),
	task: Type.String({ description: "Instructions for this subagent" }),
	cwd: Type.Optional(Type.String({ description: "Working directory for this subagent" })),
});

export default function (pi: ExtensionAPI) {
	pi.registerTool({
		name: "batch_subagent",
		label: "Batch Subagent",
		description:
			"Spawn multiple subagent processes in parallel and return ALL results at once. " +
			"The parent agent does not attend execution — all subagents run concurrently and " +
			"results are consolidated into a single response. Ideal for reading many files and " +
			"summarizing each, or running independent analyses with a different model. " +
			'Agents are discovered from ~/.pi/agent/agents/*.md. Use "list_agents" in task to see available agents.',
		parameters: Type.Object({
			tasks: Type.Array(TaskItem, {
				description: "Array of {agent, task} objects. All run in parallel, all results returned at once.",
			}),
		}),

		async execute(_toolCallId, params, signal, _onUpdate, ctx) {
			const { tasks } = params;

			if (!tasks || tasks.length === 0) {
				return {
					content: [{ type: "text", text: "No tasks provided." }],
					details: { results: [] } as BatchDetails,
				};
			}

			const agents = discoverAgents();

			// Handle list_agents special task
			if (tasks.length === 1 && tasks[0].task === "list_agents") {
				const available =
					agents.map((a) => `- **${a.name}**: ${a.description}${a.model ? ` (model: ${a.model})` : ""}`).join("\n") ||
					"  No agents found. Create agent files in ~/.pi/agent/agents/*.md";
				return {
					content: [
						{
							type: "text",
							text: `## Available Agents\n\n${available}`,
						},
					],
					details: { results: [] } as BatchDetails,
				};
			}

			// Resolve agents for each task
			const resolved: Array<{ agent: AgentConfig; task: string; cwd?: string }> = [];
			const errors: string[] = [];

			for (const t of tasks) {
				if (t.task === "list_agents") continue; // skip list_agents in mixed batches
				const agent = agents.find((a) => a.name === t.agent);
				if (!agent) {
					errors.push(`Unknown agent: "${t.agent}"`);
				} else {
					resolved.push({ agent, task: t.task, cwd: t.cwd });
				}
			}

			if (resolved.length === 0 && errors.length > 0) {
				const available = agents.map((a) => `"${a.name}"`).join(", ") || "none";
				return {
					content: [
						{
							type: "text",
							text: `${errors.join("\n")}\n\nAvailable agents: ${available}`,
						},
					],
					details: { results: [] } as BatchDetails,
				};
			}

			// Run all agents in parallel
			const results = await Promise.all(
				resolved.map((r) => runAgent(ctx.cwd, r.agent, r.task, r.cwd, signal)),
			);

			// Build consolidated output
			const successCount = results.filter((r) => r.exitCode === 0).length;
			const lines: string[] = [];
			lines.push(`## Batch Results: ${successCount}/${results.length} succeeded`);
			lines.push("");

			for (const r of results) {
				const status = r.exitCode === 0 ? "✓" : "✗";
				lines.push(`### ${status} ${r.agent}`);
				lines.push("");
				lines.push(`**Task:** ${r.task}`);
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
		},

		renderCall(args, theme) {
			const tasks = args.tasks || [];
			let text = theme.fg("toolTitle", theme.bold("batch_subagent ")) + theme.fg("accent", `${tasks.length} task${tasks.length !== 1 ? "s" : ""}`);
			for (const t of tasks.slice(0, 5)) {
				const preview = t.task.length > 50 ? `${t.task.slice(0, 50)}...` : t.task;
				text += `\n  ${theme.fg("accent", t.agent)}${theme.fg("dim", ` ${preview}`)}`;
			}
			if (tasks.length > 5) {
				text += `\n  ${theme.fg("muted", `... +${tasks.length - 5} more`)}`;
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

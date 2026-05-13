import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import * as fs from "node:fs";
import type { Message } from "@mariozechner/pi-ai";
import type { AgentConfig, TaskResult } from "./types.js";
import { getFinalOutput, getPiInvocation } from "./process.js";

// ---------------------------------------------------------------------------
// Run a single subagent
// ---------------------------------------------------------------------------

export function runAgent(
    defaultCwd: string,
    agent: AgentConfig,
    task: string,
    cwd: string | undefined,
    filePaths: string[],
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

        // Pass file paths as regular messages (NOT @file).
        // @file causes pi to read and inline file contents into the initial message,
        // which still causes E2BIG for large files. By passing paths as plain text,
        // the subagent uses its `read` tool to fetch contents on demand.
        if (filePaths.length > 0) {
            const fileList = filePaths.join(", ");
            args.push(`${task}\n\nFiles to process: ${fileList}`);
        } else {
            args.push(task);
        }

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

        proc.on("error", (err: NodeJS.ErrnoException) => {
            if (timeoutId) clearTimeout(timeoutId);
            cleanup();
            resolve({
                agent: agent.name,
                task,
                files: [],
                exitCode: 1,
                output: "",
                stderr: `Failed to spawn subagent process: ${err.message}`,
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

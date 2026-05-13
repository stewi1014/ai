import type { Message } from "@mariozechner/pi-ai";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AgentConfig {
    name: string;
    description: string;
    tools?: string[];
    model?: string;
    thinking?: string;
    timeout?: number;
    batch_size?: number;
    guidance?: string;
    systemPrompt: string;
}

export interface TaskResult {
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

export interface BatchDetails {
    results: TaskResult[];
}

// Default maximum total file size per batch — limits how many files
// a single subagent needs to read via its `read` tool
export const MAX_CONTENT_SIZE = 256 * 1024;

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { getAgentDir, parseFrontmatter } from "@mariozechner/pi-coding-agent";
import type { AgentConfig } from "./types.js";

// ---------------------------------------------------------------------------
// Agent discovery (cached to avoid sync I/O on every turn)
// ---------------------------------------------------------------------------

let cachedAgents: AgentConfig[] | null = null;

export function discoverAgents(): AgentConfig[] {
    if (cachedAgents !== null) return cachedAgents;

    const agents: AgentConfig[] = [];
    const seen = new Set<string>();

    // Discover from the extension's own agents/ directory
    const extAgentsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "agents");
    discoverFromDir(extAgentsDir, agents, seen);

    // Also discover from the user's global agents/ directory
    discoverFromDir(path.join(getAgentDir(), "agents"), agents, seen);

    cachedAgents = agents;
    return cachedAgents;
}

export function resetAgentCache(): void {
    cachedAgents = null;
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

        const timeout = frontmatter.timeout ? Number(frontmatter.timeout) : undefined;
        const thinking = frontmatter.thinking ? String(frontmatter.thinking) : undefined;
        const batchSize = frontmatter.batch_size ? Number(frontmatter.batch_size) : undefined;
        const guidance = frontmatter.guidance;

        agents.push({
            name: frontmatter.name,
            description: frontmatter.description,
            tools: tools && tools.length > 0 ? tools : undefined,
            model: frontmatter.model,
            thinking,
            timeout,
            batch_size: batchSize,
            guidance,
            systemPrompt: body,
        });
    }
}

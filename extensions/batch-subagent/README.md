# Batch Subagent

Spawn multiple subagent processes in parallel and return all results at once.

## Overview

`batch_subagent` runs subagents sequentially and returns a single consolidated result when **all** finish. The parent agent does not observe execution — it receives every subagent's output in one response.

Sequential execution ensures timeouts apply to actual execution time (critical for single-model providers like llama.cpp where queued processes don't start until prior ones complete).

**Ideal for:**
- Building file indexes (read many files, summarize each)
- Independent analyses (parallel code reviews, security scans)
- File pre-loading (include file contents in prompts so subagents skip reads)

## Installation

Copy agent definitions to your agents directory, then `/reload`:

```bash
mkdir -p ~/.pi/agent/agents
cp agents/*.md ~/.pi/agent/agents/
```

## Usage

### Basic pattern

Provide a **global task** (shared by all subagents) and a list of **subagents** with their files:

```json
{
  "task": "Summarize this file",
  "subagents": [
    { "files": ["src/main.c"] },
    { "files": ["src/app.c"] },
    { "files": ["src/window.c"] }
  ],
  "agent": "indexer"
}
```

Each subagent receives the global task plus its file contents. One subagent per file — never batch multiple unrelated files into one subagent.

### Per-subagent task override

Each subagent can optionally provide its own `task` to override the global instruction:

```json
{
  "task": "Review this code",
  "subagents": [
    { "files": ["src/main.c"] },
    { "task": "Review for security issues only", "files": ["src/crypto.c"] }
  ],
  "agent": "reviewer"
}
```

### Options

| Parameter | Type | Description |
|-----------|------|-------------|
| `task` | `string` | Global task instruction applied to every subagent |
| `subagents` | `Array<{task?: string, files?: string[]}>` | Subagent definitions. Each inherits the global task unless overridden. |
| `agent` | `string` | Agent name. Must be configured in `~/.pi/agent/agents/*.md` |
| `timeout` | `number?` | Per-subagent timeout in milliseconds |
| `cwd` | `string?` | Working directory for all subagents |

## Agent Definitions

Agents are markdown files with YAML frontmatter:

```markdown
---
name: my-agent
description: What this agent does
tools: read, grep
model: claude-haiku-4-5
timeout: 30000
---

System prompt for the agent goes here.
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Unique identifier |
| `description` | Yes | One-line description (shown in agent listings) |
| `tools` | No | Comma-separated tool names |
| `model` | No | Model to use (agent default only) |
| `timeout` | No | Default per-subagent timeout (ms). Overridable in tool calls. |
| Body | No | System prompt |

## Included Agents

| Agent | Purpose |
|-------|---------|
| `indexer` | Read a file and return a 1-2 sentence summary |
| `reviewer` | Review code and provide structured feedback |

## Differences from `subagent`

| Feature | `subagent` | `batch_subagent` |
|---------|------------|------------------|
| Parallel | Yes (max 8, 4 concurrent) | No (sequential) |
| Chain mode | Yes | No |
| Streaming | Yes | No (all-or-nothing) |
| File pre-loading | No | Yes |
| Per-subagent timeout | No | Yes |
| Single-model safe | No | Yes |

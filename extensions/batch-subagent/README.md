# Batch Subagent

Spawn multiple subagent processes in parallel and return ALL results at once.

## Overview

Unlike the standard `subagent` tool which returns results as each subagent completes, `batch_subagent` spawns all subagents concurrently and returns a consolidated result only when ALL subagents finish. The parent agent does not attend execution — it simply receives every subagent's output in one response.

This is ideal for:
- **Building file indexes**: Read many files and summarize each one
- **Independent analyses**: Run parallel code reviews, security scans, etc.
- **Model efficiency**: Avoid switching models on single-model backends by batching all subagent work together

## Installation

Copy agent definitions to your agents directory:

```bash
mkdir -p ~/.pi/agent/agents
cp agents/*.md ~/.pi/agent/agents/
```

Then reload pi to pick up the extension:

```
/reload
```

## Usage

### List available agents

```
Use batch_subagent with task "list_agents" to see what agents are available
```

### Batch file indexing

```
Use batch_subagent with the indexer agent to summarize these files:
- src/main.c
- src/app.c
- src/window.c
```

This generates a tool call like:

```json
{
  "tasks": [
    { "agent": "indexer", "task": "Summarize src/main.c" },
    { "agent": "indexer", "task": "Summarize src/app.c" },
    { "agent": "indexer", "task": "Summarize src/window.c" }
  ]
}
```

All three subagents run in parallel. Results are returned as a single consolidated markdown response.

### Custom working directory

Each task can specify its own working directory:

```json
{
  "tasks": [
    { "agent": "indexer", "task": "Summarize src/lib.c", "cwd": "/path/to/project-a" },
    { "agent": "indexer", "task": "Summarize src/main.c", "cwd": "/path/to/project-b" }
  ]
}
```

## Agent Definitions

Agents are markdown files with YAML frontmatter, stored in `~/.pi/agent/agents/`:

```markdown
---
name: my-agent
description: What this agent does
tools: read, grep, find
model: claude-haiku-4-5
---

System prompt for the agent goes here.
```

### Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Unique agent identifier |
| `description` | Yes | One-line description (shown in agent listings) |
| `tools` | No | Comma-separated tool names (e.g., `read, grep, find`) |
| `model` | No | Model to use (e.g., `claude-haiku-4-5`) |
| Body | No | System prompt text |

## Included Agents

| Agent | Purpose |
|-------|---------|
| `indexer` | Read a file and return a 1-2 sentence summary |

## Tool Call

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `tasks` | `Array<{agent, task, cwd?}>` | Tasks to run in parallel |

**Result:** Consolidated markdown with all subagent outputs, usage stats, and per-task status.

## Differences from `subagent`

| Feature | `subagent` | `batch_subagent` |
|---------|------------|------------------|
| Parallel mode | Yes (max 8, 4 concurrent) | Yes (unlimited, all concurrent) |
| Chain mode | Yes | No |
| Streaming updates | Yes | No (all-or-nothing) |
| Project agents | Yes (`.pi/agents/`) | No (`~/.pi/agent/agents/` only) |
| Model switching | Per-agent | Per-agent |
| Result delivery | Per-completion | All at once |

# Batch Subagent

Read files and delegate them to a subagent for processing. Files are automatically split across subagent invocations based on `batch_size`.

## Overview

`batch_subagent` reads file contents and runs one or more subagent processes to process them. The caller provides a task and a list of files - the tool handles reading, splitting, and executing. All subagents run sequentially so timeouts apply to actual execution time (critical for single-model providers like llama.cpp where queued processes don't start until prior ones complete).

**Ideal for:**
- Building file indexes (read many files, summarize each)
- Summarizing library documentation (read docs and produce descriptions for lookup)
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

Provide a **global task** and a list of **files**:

```json
{
  "task": "Briefly summarize this file",
  "files": ["src/main.c", "src/app.c", "src/window.c"],
  "agent": "indexer"
}
```

For agents that define task parameters (e.g. detail levels), use the **keyword** — do not describe the level.

### Example tasks

```json
{ "task": "Briefly summarize each file" }
{ "task": "Detailed summary of each file, including key types and functions" }
{ "task": "Deep analysis of each file: purpose, API surface, dependencies, and usage patterns" }
```

The tool reads all file contents and splits them across one or more subagent invocations based on `batch_size`. You don't need to worry about how many subagents are created - it's handled automatically.

### How splitting works

Files are split by content size, not by count. The `batch_size` parameter (configurable per agent) determines the maximum bytes per subagent. When cumulative content would exceed `batch_size`, a new batch starts automatically.

### Options

| Parameter | Type | Description |
|-----------|------|-------------|
| `task` | `string` | Global task instruction applied to all files |
| `files` | `string[]` | File paths to read and process. Contents are split across subagents by `batch_size`. |
| `agent` | `string` | Agent name. Must be configured in `~/.pi/agent/agents/*.md` |
| `timeout` | `number?` | Per-subagent timeout in milliseconds |
| `cwd` | `string?` | Working directory for all subagents |

### What to be aware of

- The output shows how many files were processed and how many subagent runs occurred.
- Each subagent receives all the file contents for its batch.

## Agent Definitions

Agents are markdown files with YAML frontmatter:

```markdown
---
name: my-agent
description: What this agent does
tools: read, grep
model: claude-haiku-4-5
timeout: 30000
batch_size: 80000
guidance: |
  Detail levels (use the keyword, do not describe the level):
  - brief — 1 sentence summary
  - detailed — 2-4 sentences with key types
  Output format: numbered list of findings.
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
| `batch_size` | No | Maximum bytes per subagent batch. Controls how files are split. Default: 100 KB |
| `guidance` | No | Task parameter instructions (detail levels, output format, etc.). Injected into the system prompt at runtime. |
| Body | No | System prompt |

## Included Agents

| Agent | Purpose |
|-------|---------|  
| `indexer` | Read files and return summaries. |
| `reviewer` | Review code and provide structured feedback. |

## Differences from `subagent`

| Feature | `subagent` | `batch_subagent` |
|---------|------------|------------------|
| Parallel | Yes (max 8, 4 concurrent) | No (sequential) |
| Chain mode | Yes | No |
| Streaming | Yes | No (all-or-nothing) |
| File pre-loading | No | Yes |
| Per-subagent timeout | No | Yes |
| Single-model safe | No | Yes |
| API simplicity | Manual task/subagent setup | Just provide files |

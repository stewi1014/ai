# Collection of AI stuff

A pi package containing centralized AI configuration, custom skills, and extensions for the pi coding agent.

## Package Information

This repository is distributed as a pi package: `@stewi1014/ai`

The package contains:

- **skills**: Custom pi skills for specialized workflows
- **extensions**: TypeScript extensions to extend pi's capabilities
- **prompts**: Prompt templates
- **themes**: Custom themes

## Directory Structure

```
ai/
├── package.json              # Pi package manifest
├── README.md                 # This file
├── AGENTS.md                 # Context file for pi
├── skills/                   # Custom pi skills
│   ├── pi-configuration/     # Skill for configuring pi
│   │   └── SKILL.md
│   └── dev-directory/        # Skill for managing Dev directory
│       └── SKILL.md
├── extensions/               # Custom extensions
├── prompts/                  # Prompt templates
├── themes/                   # Custom themes
└── reference/                # Reference documents
```

## Installation

### Install from Git

```bash
# Global installation
pi install git:github.com/stewi1014/ai

# Project installation (writes to .pi/settings.json)
pi install git:github.com/stewi1014/ai -l
```

### Install from Local Path

```bash
# If you have the repository locally
pi install /absolute/path/to/ai
# or
pi install ./relative/path/to/ai
```

### Manual Configuration

Add the package to your `settings.json`:

```json
{
  "packages": ["git:github.com/stewi1014/ai"]
}
```

Then run `/reload` in pi interactive mode.

## Usage

### Using Skills

Once configured, skills are automatically available:

```bash
# In pi interactive mode
/skill:pi-configuration     # Configure pi using this package
/skill:dev-directory        # Manage repositories in Dev directory
```

### Git Submodule Integration

To use this package across multiple projects:

```bash
# Add as submodule to any project
cd <project-dir>
git submodule add https://github.com/stewi1014/ai .pi/ai

# Add to project settings.json
cat > .pi/settings.json << 'EOF'
{
  "packages": ["./.pi/ai"]
}
EOF

# Commit
git add .pi
git commit -m "Add AI configuration package as submodule"
```

Project-level settings override global settings, so each project can use its own copy.

## Creating New Skills

1. Create a directory in `skills/` with your skill name
2. Add a `SKILL.md` file with frontmatter:

```markdown
---
name: my-skill
description: What this skill does and when to use it.
---

# My Skill

## Setup

Setup instructions here.

## Usage

How to use this skill.
```

3. Commit and the skill will be automatically discovered by pi (after `/reload`)

## Creating Extensions

1. Create a directory in `extensions/` with your extension name
2. Add an `index.ts` file:

```typescript
import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "my-tool",
    description: "My custom tool",
    parameters: { type: "object", properties: {} },
    execute: async (params) => "Result",
  });
}
```

3. Add a `package.json` with `"type": "module"`

## Reference Materials

The `reference/` directory contains PDF and documentation files for reference purposes.

## Resources

- [Pi Packages Documentation](https://github.com/badlogic/pi-mono/blob/main/docs/packages.md)
- [Pi Documentation](https://pi.dev)
- [Pi Skills Guide](https://github.com/badlogic/pi-mono/blob/main/docs/skills.md)
- [Pi Extensions Guide](https://github.com/badlogic/pi-mono/blob/main/docs/extensions.md)
- [Pi Settings Guide](https://github.com/badlogic/pi-mono/blob/main/docs/settings.md)

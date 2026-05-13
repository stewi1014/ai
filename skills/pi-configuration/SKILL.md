---
name: pi-configuration
description: ANY modification to pi/ai agent configuration — skills, extensions, prompts, themes, templates, settings, keybindings, models, packages, tools. MUST be used for ALL ai agent configuration changes, not just additions. ALWAYS check this repository (/home/stewi/Dev/github.com/stewi1014/ai) FIRST before creating anything new — it already contains most skills, extensions, and resources you might need. Trigger on: "add a skill", "create a skill", "add extension", "add prompt", "add theme", "modify a skill", "edit a skill", "change a skill", "update a skill", "fix a skill", "add a tool", "custom tool", "add a prompt template", "configure pi", "pi settings", "agent config", "model config", "keybinding", "theme change", "package install", or ANYTHING related to pi/ai agent configuration, customization, or setup.
---

# Pi Configuration Skill

> **CRITICAL**: This skill governs ALL modifications to the pi/ai agent configuration. Before doing ANYTHING related to skills, extensions, prompts, themes, tools, or agent setup — **check this repository first**. It already contains most resources you might need.

This skill guides agents on how to modify the `@stewi1014/ai` package - a pi package bundle containing skills, extensions, prompts, and themes for customizing the pi coding agent.

## Repository Overview

This repository (`/home/stewi/Dev/github.com/stewi1014/ai`) is the **default and primary** location for all pi configuration resources. It follows the standard pi package structure with conventional directories.

### ⚠️ Always Check This Repo First

Before creating any new skill, extension, prompt, or theme:

1. **Check if it already exists** in this repository
2. **Check if an existing resource can be modified** instead of creating a new one
3. **Only create new resources** if nothing suitable exists

The repo already contains:
- **Skills**: c23-development, dev-directory, glib, gtk4, libclod-development, libclod-usage, pi-configuration, skill-creator
- **Extensions**: batch-subagent (with indexer and reviewer agents)
- **Prompts**: qwen3.7-27B.jinja

```bash
# Always start here:
ls /home/stewi/Dev/github.com/stewi1014/ai/skills/
ls /home/stewi/Dev/github.com/stewi1014/ai/extensions/
ls /home/stewi/Dev/github.com/stewi1014/ai/prompts/
```

### Directory Structure

```
ai/
├── skills/                    # Agent skills (on-demand capabilities)
│   ├── pi-configuration/      # This skill - guides pi package modifications
│   ├── dev-directory/         # Guidelines for using the Dev directory
│   ├── skill-creator/         # Framework for creating/improving skills
│   ├── c23-development/       # C23 language development best practices
│   ├── glib/                  # GLib/GIO/GObject/GModule guidance
│   ├── gtk4/                  # GTK4/GDK/GSK guidance
│   ├── libclod-development/   # libclod library development
│   └── libclod-usage/         # Using libclod in other projects
│
├── extensions/                # TypeScript extensions
│   └── batch-subagent/        # Batch subagent tool (indexer + reviewer agents)
│
├── prompts/                   # Prompt templates
│   └── qwen3.7-27B.jinja      # Qwen 3.7 27B prompt template
│
└── themes/                    # Theme definitions
```

### Package Configuration

- `skills/` - Directories containing `SKILL.md` files
- `extensions/` - TypeScript modules (`.ts`/`.js`)
- `prompts/` - Markdown prompt templates (`.md`, `.jinja`)
- `themes/` - Theme definitions (`.json`)

## Adding a New Skill

**⚠️ CRITICAL FIRST STEP**: Before creating any new skill, **ALWAYS check this repository first** (`/home/stewi/Dev/github.com/stewi1014/ai`). Most skills already exist here. Creating duplicates is wasteful.

```bash
# Step 0: Check what's already here
ls /home/stewi/Dev/github.com/stewi1014/ai/skills/
# Read existing skill descriptions to see if one already fits
head -5 /home/stewi/Dev/github.com/stewi1014/ai/skills/*/SKILL.md
```

**Important**: This repository (`/home/stewi/Dev/github.com/stewi1014/ai`) is the DEFAULT and ONLY location for new skills. When a user asks to "add a skill" or "create a skill", ALWAYS add it to this repository's `skills/` directory — never elsewhere.

Skills are self-contained capability packages that pi loads on-demand. Each skill provides specialized workflows, setup instructions, and helper scripts.

### Skill Structure

```
skills/<skill-name>/
├── SKILL.md          # Required: frontmatter + instructions
├── scripts/          # Optional: executable helper scripts
│   └── process.sh
├── references/       # Optional: detailed documentation
│   └── guide.md
└── assets/           # Optional: templates, icons, etc.
    └── template.json
```

### Creating a Skill

1. **Create the skill directory**:

   ```bash
   mkdir -p skills/<skill-name>
   ```

2. **Create `SKILL.md` with YAML frontmatter**:

   ```markdown
   ---
   name: <skill-name>
   description: Brief description of what this skill does and when to use it. Be specific about triggering contexts.
   ---

   # <Skill Name>

   ## Overview

   What this skill enables and when to use it.

   ## Setup

   Any one-time setup requirements.

   ## Usage

   Step-by-step instructions for using this skill.
   ```

3. **Add optional resources** (scripts, references, assets) as needed.

4. **Make scripts executable**:

   ```bash
   chmod +x skills/<skill-name>/scripts/*.sh
   ```

5. **Commit and push**:
   ```bash
   git add skills/<skill-name>/
   git commit -m "feat: add new skill: <skill-name>"
   git push
   ```

### Skill Frontmatter Guidelines

- **name**: Must match the directory name exactly. Lowercase a-z, 0-9, hyphens only. Max 64 characters.
- **description**: Critical for skill triggering. Include both what the skill does AND specific contexts for when to use it. Be "pushy" - list various phrasings that should trigger the skill.

### Example Skill

````markdown
---
name: pdf-processing
description: Extracts text and tables from PDF files, fills PDF forms, and merges multiple PDFs. Use when working with PDF documents, extracting content, or processing forms.
---

# PDF Processing

## Setup

```bash
npm install -g pdftotext qpdf
```
````

## Extract Text

```bash
./scripts/extract-text.sh input.pdf output.txt
```

## Merge PDFs

```bash
./scripts/merge.sh output.pdf file1.pdf file2.pdf
```

```

## Adding a New Extension

Extensions are TypeScript modules that extend pi's behavior with custom tools, commands, event handlers, and UI components.

### Extension Structure

```

extensions/<extension-name>/
├── index.ts # Required: extension entry point
├── package.json # Required: with "type": "module"
└── README.md # Optional: documentation

````

### Creating an Extension

1. **Create the extension directory**:
   ```bash
   mkdir -p extensions/<extension-name>
````

2. **Create `package.json`**:

   ```json
   {
     "name": "<extension-name>",
     "version": "1.0.0",
     "type": "module"
   }
   ```

3. **Create `index.ts`**:

   ```typescript
   import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
   import { Type } from "typebox";

   export default function (pi: ExtensionAPI) {
     pi.registerTool({
       name: "my-tool",
       description: "My custom tool description",
       parameters: Type.Object({
         param: Type.String({ description: "Parameter description" }),
       }),
       execute: async (toolCallId, params, signal, onUpdate, ctx) => {
         return {
           content: [{ type: "text", text: "Tool result" }],
           details: {},
         };
       },
     });
   }
   ```

4. **Commit and push**:
   ```bash
   git add extensions/<extension-name>/
   git commit -m "feat: add new extension: <extension-name>"
   git push
   ```

## Adding Prompt Templates

Prompt templates are reusable Markdown snippets that expand via `/template-name` command.

### Prompt Structure

```
prompts/<prompt-name>.md
```

### Creating a Prompt Template

1. **Create the prompt file**:

   ```markdown
   ---
   description: Brief description shown in autocomplete
   argument-hint: "[optional arguments]"
   ---

   # Prompt Content

   The actual prompt text. Use $1, $2, etc. for positional arguments.

   ## Example

   Usage: /prompt-name arg1 arg2
   ```

2. **Commit and push**:
   ```bash
   git add prompts/<prompt-name>.md
   git commit -m "feat: add prompt template: <prompt-name>"
   git push
   ```

## Adding Themes

Themes are JSON files defining TUI colors.

### Creating a Theme

1. **Create the theme file**:

   ```bash
   cat > themes/<theme-name>.json << 'EOF'
   {
     "$schema": "https://raw.githubusercontent.com/badlogic/pi-mono/main/packages/coding-agent/src/modes/interactive/theme/theme-schema.json",
     "name": "<theme-name>",
     "vars": {
       "primary": "#00aaff"
     },
     "colors": {
       "accent": "primary",
       "border": "primary",
       ...
     }
   }
   EOF
   ```

2. **Commit and push**:
   ```bash
   git add themes/<theme-name>.json
   git commit -m "feat: add theme: <theme-name>"
   git push
   ```

## Modifying Existing Resources

> **Most common workflow**: When asked to change, fix, update, or improve any ai agent configuration, the resource likely already exists in this repo. Check here first before creating anything new.

### Skills

1. Edit the `SKILL.md` file directly:

   ```bash
   nano skills/<skill-name>/SKILL.md
   ```

2. Update scripts or references as needed.

3. Commit changes:
   ```bash
   git add skills/<skill-name>/
   git commit -m "refactor: improve <skill-name> skill"
   git push
   ```

### Extensions

1. Edit TypeScript files:

   ```bash
   nano extensions/<extension-name>/index.ts
   ```

2. Run TypeScript type checking:

   ```bash
   cd extensions/<extension-name>
   npx tsc --noEmit
   ```

3. Commit changes:
   ```bash
   git add extensions/<extension-name>/
   git commit -m "refactor: improve <extension-name> extension"
   git push
   ```

## Testing Changes

### Reload pi

After making changes, reload pi to pick up updates:

```bash
/reload
```

### Verify Skill Loading

Check that skills are discovered:

```bash
# In pi interactive mode
/skill:

# Should show your new skill in the autocomplete
```

### Verify Extension Loading

Check extension logs:

```bash
# pi should log extension loading in verbose mode
pi --verbose
```

## Package Usage in Projects

### Global Installation

The package is typically installed globally:

```bash
pi install git:github.com/stewi1014/ai
```

### Project-Level Installation

Add as a project dependency:

```bash
cd <project-dir>
pi install -l git:github.com/stewi1014/ai
```

This adds the package to `.pi/settings.json` for project-specific configuration.

### Development Workflow

When developing this package:

1. The package lives at `/home/stewi/Dev/github.com/stewi1014/ai`
2. Changes are made directly in this directory
3. Use `/reload` to pick up changes without reinstalling
4. Commit and push to share changes

## Troubleshooting

### Skill Not Loading

1. Verify directory structure:

   ```bash
   ls -la skills/<skill-name>/
   ```

2. Check frontmatter format:

   ```bash
   head -5 skills/<skill-name>/SKILL.md
   ```

3. Ensure name matches directory:

   ```bash
   grep "^name:" skills/<skill-name>/SKILL.md
   ```

4. Reload pi:
   ```bash
   /reload
   ```

### Extension Syntax Error

1. Run type checking:

   ```bash
   cd extensions/<extension-name>
   npx tsc --noEmit
   ```

2. Check for CommonJS vs ESM issues:

   ```bash
   cat package.json  # Should have "type": "module"
   ```

3. Check import paths are relative:
   ```typescript
   import { something } from "./local-module"; // ✅
   import { something } from "package-name"; // ❌ (not bundled)
   ```

### Resource Not Discovering

1. Check file extensions:
   - Skills: must have `SKILL.md`
   - Extensions: must be `.ts` or `.js`
   - Prompts: must be `.md`
   - Themes: must be `.json`

2. Verify file is not ignored by git (check `.gitignore`)

3. Reload pi:
   ```bash
   /reload
   ```

## Reference Documentation

- [Pi Packages](https://github.com/badlogic/pi-mono/blob/main/docs/packages.md) - Package structure and installation
- [Pi Skills](https://github.com/badlogic/pi-mono/blob/main/docs/skills.md) - Skill specification and best practices
- [Pi Extensions](https://github.com/badlogic/pi-mono/blob/main/docs/extensions.md) - Extension API reference
- [Prompt Templates](https://github.com/badlogic/pi-mono/blob/main/docs/prompt-templates.md) - Template syntax
- [Themes](https://github.com/badlogic/pi-mono/blob/main/docs/themes.md) - Theme customization
- [Agent Skills Standard](https://agentskills.io/specification) - Skills specification

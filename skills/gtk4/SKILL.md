---
name: gtk4
description: Provides guidance for working with GTK4 — the GNOME graphical user interface toolkit. Use when writing C code that uses GTK4, GDK, or GTK's rendering subsystem (GSK). Trigger when users mention GTK widgets, windows, layouts, CSS styling in GTK, input handling, drawing with Cairo/GSK, GDK surfaces, clipboard, drag-and-drop, actions, application lifecycle, or any GTK4/GDK/GSK API. Also triggers for GNOME desktop application development.
---

# GTK4

## Repository Location

```
/home/stewi/Dev/gitlab.gnome.org/GNOME/gtk
```

## Scope

This skill covers:

- **GTK** — Widget toolkit, layouts, application framework, dialogs, file choosers, actions
- **GDK** — Graphics device abstraction, input handling, surfaces, cursors, keymaps
- **GSK** — GTK Scene Kit, rendering pipeline, scene graph, paint nodes

## Setup

No special setup required. The source and documentation are in the local clone at the path above.

## Usage

When working with this codebase, consult the local documentation before guessing API behavior. Key areas to explore:

- `docs/` — Project documentation (coding style, release notes, symbol handling)
- `docs/reference/` — API reference documentation for GDK, GSK, GTK
- `gtk/` — GTK source code
- `gdk/` — GDK source code
- `gsk/` — GTK Scene Kit source code
- `demos/` — Example applications
- `examples/` — Example code
- `tests/` and `testsuite/` — Test cases (useful for understanding usage patterns)
- `meson.build` — Build configuration

## Important

This skill is a **bare skeleton**. As you gain experience using GTK4/GDK/GSK:

1. **Update this skill** with key insights, patterns, and gotchas you encounter
2. **Document important files** you find useful beyond those listed above
3. **Record common pitfalls** (widget lifecycle, signal handling, CSS theming, rendering, cross-platform considerations)
4. **Note build system patterns** (meson usage, pkg-config, dependencies, linking)
5. **Capture usage patterns** from `demos/`, `examples/`, and `tests/` directories

The more this skill is populated with real-world knowledge, the more useful it becomes for future work.

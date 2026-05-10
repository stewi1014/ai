---
name: glib
description: Provides guidance for working with GLib, GIO, GObject, and GModule — the core C library for GNOME. Use when writing C code that uses glib, gio, gobject, gmodule, or GNOME ecosystem libraries. Trigger when users mention GError, GMainLoop, GString, GPtrArray, GDBus, GSettings, GApplication, file I/O with GIO, object system patterns (GObject, GType), memory management with g_malloc/g_free, or any GLib/GIO/GObject/GModule API.
---

# GLib / GIO / GObject / GModule

## Repository Location

```
/home/stewi/Dev/gitlab.gnome.org/GNOME/glib
```

## Scope

This skill covers:

- **GLib** — Core utilities (data structures, strings, error handling, main loops, threading, file utilities, etc.)
- **GIO** — I/O abstractions (file operations, streams, channels, async I/O, resources, DBus, settings, application framework)
- **GObject** — Object system (GType, GValue, signals, properties, refcounting, interfaces, boxed types)
- **GModule** — Dynamic module loading

## Setup

No special setup required. The source and documentation are in the local clone at the path above.

## Usage

When working with this codebase, consult the local documentation before guessing API behavior. Key areas to explore:

- `docs/` — Project documentation (build instructions, platform notes, roadmap)
- `docs/reference/` — API reference documentation for GIO, GObject, GModule
- `glib/` — GLib source code
- `gio/` — GIO source code
- `gobject/` — GObject source code
- `gmodule/` — GModule source code
- `meson.build` — Build configuration

## Important

This skill is a **bare skeleton**. As you gain experience using GLib/GIO/GObject/GModule:

1. **Update this skill** with key insights, patterns, and gotchas you encounter
2. **Document important files** you find useful beyond those listed above
3. **Record common pitfalls** (memory management, refcounting, signal patterns, async I/O, etc.)
4. **Note build system patterns** (meson usage, pkg-config, dependencies)

The more this skill is populated with real-world knowledge, the more useful it becomes for future work.

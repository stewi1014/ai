---
name: gtk4
description: Guidance for GTK4/GDK/GSK development. An up-to-date local clone of the GTK4 upstream repo is at /home/stewi/Dev/gitlab.gnome.org/GNOME/gtk — ALWAYS use it as the reference for API information instead of system headers (which lack docs and may be outdated). Search the clone's headers (gtk/*.h, gdk/*.h, gsk/*.h) for signatures, read docs/reference/ for API docs, and check demos/, examples/, tests/ for usage patterns. Target the latest APIs in the clone for new development. Use this whenever the user mentions GTK widgets, windows, layouts, CSS, drawing, GDK surfaces, clipboard, drag-and-drop, actions, application lifecycle, GNOME desktop apps, or any GTK4/GDK/GSK API — even if they don't explicitly say "GTK4".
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

No special setup required. The repository at the path above is an **up-to-date local clone of the upstream source**, used as the primary reference for API information. Projects compile against system-installed headers (via pkg-config), but those headers lack documentation, may be outdated, and can be misleading.

**For all API questions — function signatures, conventions, patterns, best practices — consult the clone, not the system headers.** The clone will always be the most current version. Target the latest APIs for new development; older versions are only relevant for legacy compatibility.

**When triggered, your first step should be searching the repository** for relevant headers, documentation, or usage examples before answering.

## Documentation Files

### Project Documentation (`docs/`)

| File | Description |
|------|-------------|
| `docs/CODING-STYLE.md` | Coding conventions for GTK source: line width, indentation, braces, conditions, functions, memory allocation |
| `docs/CODEOWNERS` | Code review responsibilities mapping file patterns to responsible GitLab users |
| `docs/RELEASE-HOWTO.md` | Step-by-step guide for preparing and releasing GTK: build verification, documentation, tarballs, tags |
| `docs/symbolic-icons.md` | SVG format for GTK's recolorable symbolic icons: allowed primitives, attributes, CSS color rules |
| `docs/iconcache.txt` | Binary cache file format for storing icon theme information |
| `docs/sizing-test.txt` | Behavior and expected results of GTK window and widget sizing functions |
| `docs/text_widget_internals.txt` | Internal data structures of GtkTextView: BTree, line segments, tag handling, Pango layout |
| `docs/tree-column-sizing.txt` | How GtkTreeView calculates column widths: sizing methods (grow-only, auto, fixed), RBTree structure |

### Reference Overview (`docs/reference/`)

| File | Description |
|------|-------------|
| `docs/reference/README.md` | Guidelines for contributing to GTK's API reference: comment stanzas, introspection annotations, gi-docgen markdown |

### GDK Documentation (`docs/reference/gdk/`)

| File | Description |
|------|-------------|
| `docs/reference/gdk/general.md` | GDK initialization, versioning, deprecated API warnings, version control macros |
| `docs/reference/gdk/cairo.md` | Cairo integration with GDK surfaces, rectangles, RGBA, GdkPixbuf, GdkSurface |
| `docs/reference/gdk/keys.md` | Keyboard codes, groups, modifiers, key value manipulation, consumed modifiers |
| `docs/reference/gdk/pango.md` | Pango integration: text layout, PangoContext/PangoLayout creation, PangoCairo rendering |
| `docs/reference/gdk/wayland.md` | Wayland backend: compile-time/run-time checks, GdkWaylandDisplay |
| `docs/reference/gdk/x11.md` | X11 backend: compile-time/run-time checks, GdkX11Display |
| `docs/reference/gdk/macos.md` | macOS backend: compile-time/run-time checks, GdkMacosDisplay |

### GSK Documentation (`docs/reference/gsk/`)

| File | Description |
|------|-------------|
| `docs/reference/gsk/paths.md` | GSK path API: GskPathBuilder, fill/stroke, hit testing, path length, tangents, curvature |
| `docs/reference/gsk/node-format.md` | GSK render node file format: CSS-like syntax for serializing render nodes |

### GTK Core Documentation (`docs/reference/gtk/`)

| File | Description |
|------|-------------|
| `docs/reference/gtk/overview.md` | GTK overview: dependencies (GLib, Cairo, OpenGL, Vulkan, Pango), components (GDK, GSK, GTK) |
| `docs/reference/gtk/getting_started.md` | Tutorial: basic apps, widget creation, layout containers, custom drawing, GtkBuilder |
| `docs/reference/gtk/initialization.md` | GTK initialization: `gtk_init()`, event-driven model, signals, sample main() |
| `docs/reference/gtk/building.md` | Building GTK from source with Meson: configuration, build types, dependencies |
| `docs/reference/gtk/compiling.md` | Compiling GTK apps with pkg-config: version flags, deprecated/new API handling |
| `docs/reference/gtk/running.md` | Runtime: environment variables for debugging, GTK Inspector tool |
| `docs/reference/gtk/drawing-model.md` | Drawing model: frame clock cycle (Events, Update, Layout, Paint), scene graph, GSK rendering |
| `docs/reference/gtk/actions.md` | GTK actions: functional abstraction connecting UI to callbacks, states, parameters, scopes |
| `docs/reference/gtk/coordinates.md` | Coordinate systems: CSS box model, widget coordinates, event coordinates, scaling |
| `docs/reference/gtk/css-overview.md` | CSS support: CSS node structures, selectors, Web CSS vs GTK CSS differences |
| `docs/reference/gtk/css-properties.md` | GTK CSS properties: basic types, custom properties, colors, images, media queries |
| `docs/reference/gtk/input-handling.md` | Input and events: devices, event phases, keyboard input, text input, event controllers, gestures |
| `docs/reference/gtk/drag-and-drop.md` | Drag-and-drop: event controllers, drag sources, drop targets, data transfer |
| `docs/reference/gtk/resources.md` | How to file bug reports, submit code contributions, and discuss features |
| `docs/reference/gtk/question_index.md` | FAQ index: "How do I..." questions by topic (memory, threading, widgets, i18n) |
| `docs/reference/gtk/visual_index.md` | Gallery index of all GTK widgets by category (display, buttons, entries, containers, windows) |
| `docs/reference/gtk/tools.md` | GTK development tools: node editor, builder tool, demo application |
| `docs/reference/gtk/icon-format.md` | Symbolic icon format: SVG attributes, GTK path animation (gpa) extensions, naming conventions |

### GTK Section Docs (`docs/reference/gtk/section-*.md`)

| File | Description |
|------|-------------|
| `docs/reference/gtk/section-accessibility.md` | GtkAccessible interface: roles, states, properties, relations for assistive technologies |
| `docs/reference/gtk/section-dialogs.md` | Dialog pattern: async/finish, built-in dialogs (file, color, print) |
| `docs/reference/gtk/section-list-widget.md` | Modern list widgets: GtkListView/GridView with model/factory architecture |
| `docs/reference/gtk/section-text-widget.md` | Text editing: GtkTextBuffer/GtkTextView, tags, marks, iterators, undo/redo |
| `docs/reference/gtk/section-threading.md` | Threading: thread-safe objects, immutable builders, safe threading patterns |
| `docs/reference/gtk/section-tree-widget.md` | Deprecated GtkTreeView and tree models (will be replaced by list widgets in GTK 5) |

### GTK Migration Docs (`docs/reference/gtk/migrating-*.md`)

| File | Description |
|------|-------------|
| `docs/reference/gtk/migrating-3to4.md` | Migration from GTK 3 to GTK 4: API changes, deprecated features, breaking changes |
| `docs/reference/gtk/migrating-4to5.md` | Preliminary GTK 5 migration: deprecated APIs, upcoming removals, likely changes |
| `docs/reference/gtk/migrating-2to4.md` | Brief redirect: migrate GTK 2 → GTK 3 first, then GTK 4 |

### GTK Platform Docs (`docs/reference/gtk/*.md`)

| File | Description |
|------|-------------|
| `docs/reference/gtk/windows.md` | GTK on Windows: Win32 API backend, tablet input env vars, cursor theme |
| `docs/reference/gtk/x11.md` | GTK X11 backend: env vars for sync/scaling, X Window System architecture |
| `docs/reference/gtk/wayland.md` | GTK on Wayland: WAYLAND_DISPLAY, Wayland-specific GDK APIs |
| `docs/reference/gtk/osx.md` | GTK on macOS: menus, native window controls, UTI/MIME, Vulkan/MoltenVK, publishing |
| `docs/reference/gtk/broadway.md` | GDK Broadway backend: web-based rendering via HTML5 and web sockets |

### GTK CLI Tools (`docs/reference/gtk/gtk4-*.rst`)

| File | Description |
|------|-------------|
| `docs/reference/gtk/gtk4-builder-tool.rst` | gtk4-builder-tool: validate, enumerate, preview, render, simplify UI definition files |
| `docs/reference/gtk/gtk4-demo.rst` | gtk4-demo: collection of example programs demonstrating GTK widgets |
| `docs/reference/gtk/gtk4-demo-application.rst` | gtk4-demo-application: example application demonstrating GTK4 functionality |
| `docs/reference/gtk/gtk4-image-tool.rst` | gtk4-image-tool: image info, side-by-side view, format conversion, SVG animation |
| `docs/reference/gtk/gtk4-launch.rst` | gtk4-launch: launch GTK4 apps by name via desktop file lookups |
| `docs/reference/gtk/gtk4-node-editor.rst` | gtk4-node-editor: view/edit render node files, autosave, test case saving |
| `docs/reference/gtk/gtk4-path-tool.rst` | gtk4-path-tool: SVG path decomposition, display, PNG rendering, reversal |
| `docs/reference/gtk/gtk4-query-settings.rst` | gtk4-query-settings: print GtkSettings property names and values |
| `docs/reference/gtk/gtk4-rendernode-tool.rst` | gtk4-rendernode-tool: operations on serialized GskRenderNode files |
| `docs/reference/gtk/gtk4-update-icon-cache.rst` | gtk4-update-icon-cache: create mmap-able cache files for icon themes |
| `docs/reference/gtk/gtk4-widget-factory.rst` | gtk4-widget-factory: showcase app demonstrating GTK widgets for theme developers |
| `docs/reference/gtk/gtk4-broadwayd.rst` | gtk4-broadwayd: Broadway display server for web-based GTK rendering |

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

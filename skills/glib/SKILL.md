---
name: glib
description: Guidance for GLib/GIO/GObject/GModule development. An up-to-date local clone of the GLib upstream repo is at /home/stewi/Dev/gitlab.gnome.org/GNOME/glib — ALWAYS use it as the reference for API information instead of system headers (which lack docs and may be outdated). Search the clone's headers (glib/*.h, gio/*.h, gobject/*.h) for signatures, read docs/reference/ for API docs, and check the source for usage patterns. Target the latest APIs in the clone for new development. Use this whenever the user mentions GError, GMainLoop, GString, GPtrArray, GDBus, GSettings, GApplication, file I/O with GIO, object system patterns (GObject, GType), memory management with g_malloc/g_free, reference counting, signals, properties, or any GLib/GIO/GObject/GModule API — even if they don't explicitly name the library.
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

No special setup required. The repository at the path above is an **up-to-date local clone of the upstream source**, used as the primary reference for API information. Projects compile against system-installed headers (via pkg-config), but those headers lack documentation, may be outdated, and can be misleading.

**For all API questions — function signatures, conventions, patterns, best practices — consult the clone, not the system headers.** The clone will always be the most current version. Target the latest APIs for new development; older versions are only relevant for legacy compatibility.

**When triggered, your first step should be searching the repository** for relevant headers, documentation, or usage examples before answering.

## Documentation Files

### Project Documentation (`docs/`)

| File | Description |
|------|-------------|
| `docs/CODEOWNERS` | Code review responsibilities: subsystems mapped to responsible GitLab users |
| `docs/backports.md` | Policy for backporting bug fixes and docs from unstable to stable releases |
| `docs/issue-and-merge-request-management.md` | Issue/MR triage policy: labeling, milestones, review process, release tracking |
| `docs/macros.md` | Build-time macros: G_DISABLE_ASSERT, G_DISABLE_CHECKS, G_ENABLE_DEBUG |
| `docs/meson-version.md` | Meson dependency version policy: compatibility with distros and freedesktop SDK |
| `docs/rationales.md` | Rationale behind major GLib decisions: GIR annotations, GSource API deprecation |
| `docs/releasing.md` | Release instructions: version management, changelog, signing, milestones |
| `docs/roadmap.md` | Release planning: milestones, time-based cadence, work prioritization |
| `docs/supported-platforms.md` | Supported platforms: minimum macOS/Windows/Android/Linux versions, POSIX policy |
| `docs/testing.md` | Testing policy: unit tests required, GTest framework, coverage requirements |
| `docs/toolchain-requirements.md` | Compiler requirements: C99/C11, GCC/Clang/MSVC/mingw32-w64 features |
| `docs/win32-build.md` | Windows build: MinGW-GCC and Visual Studio toolchains, prerequisites, CRT compatibility |

### Reference Overview (`docs/reference/`)

| File | Description |
|------|-------------|
| `docs/reference/AUTHORS` | List of GLib contributors |
| `docs/reference/NEWS` | Release news and changelog |

### GIO Documentation (`docs/reference/gio/`)

| File | Description |
|------|-------------|
| `docs/reference/gio/overview.md` | GIO architecture: file system model, streams, AppInfo, settings, networking, D-Bus, file monitoring |
| `docs/reference/gio/content-types.md` | Content types: MIME on UNIX, extensions on Win32, UTIs on macOS |
| `docs/reference/gio/dbus-error.md` | D-Bus error handling: remote errors, error domains, quarks |
| `docs/reference/gio/dbus-introspection.md` | D-Bus introspection XML: parsing and generation data structures |
| `docs/reference/gio/dbus-name-owning.md` | D-Bus name ownership: acquiring and releasing bus names |
| `docs/reference/gio/dbus-name-watching.md` | D-Bus name watching: monitoring name acquisition, release, renaming |
| `docs/reference/gio/dbus-utils.md` | D-Bus utilities: GUID generation, name validation, Variant↔Value conversion |
| `docs/reference/gio/error.md` | Error reporting helpers: errno to file error conversion |
| `docs/reference/gio/file-attributes.md` | File attributes: key-value pairs by namespace (standard, unix, access) |
| `docs/reference/gio/io-scheduler.md` | GIOScheduler: async I/O scheduling via main loop threads (deprecated, use ThreadPool/Task) |
| `docs/reference/gio/menu-exporter.md` | Exporting Gio.MenuModel on D-Bus via DBusMenuModel |
| `docs/reference/gio/networking.md` | Low-level networking: portability headers, Gio.networking_init() |
| `docs/reference/gio/pollable-utils.md` | Pollable I/O: pollable source/stream utilities |
| `docs/reference/gio/tls-overview.md` | TLS/DTLS: Gio.TlsConnection, automatic negotiation, certificate handling |
| `docs/reference/gio/unix-mounts.md` | UNIX mounts: mount entries, mount points, mount monitor |
| `docs/reference/gio/migrating-gconf.md` | Migrate from GConf to GSettings: API conversion, schemas, change notifications |
| `docs/reference/gio/migrating-gdbus.md` | Migrate from dbus-glib to GDBus: API comparison, g_bus_own_name(), gdbus-codegen |
| `docs/reference/gio/migrating-gnome-vfs.md` | Migrate from GnomeVFS to GIO: concepts, trash, multi-file operations |
| `docs/reference/gio/migrating-posix.md` | POSIX → GIO equivalents: file operations, streams, enumerators |
| `docs/reference/gio/gvfs-overview.odg` | GVFS architecture overview diagram |
| `docs/reference/gio/gvfs-overview.png` | GVFS architecture overview diagram |

### GIO CLI Tools (`docs/reference/gio/*.rst`)

| File | Description |
|------|-------------|
| `docs/reference/gio/gapplication.rst` | gapplication: D-Bus activation for launching and interacting with apps |
| `docs/reference/gio/gdbus-codegen.rst` | gdbus-codegen: parse D-Bus introspection XML, generate C client/server code |
| `docs/reference/gio/gdbus.rst` | gdbus: introspect, monitor, call methods, emit signals on D-Bus objects |
| `docs/reference/gio/gio-querymodules.rst` | gio-querymodules: create giomodule.cache for GIO module extension points |
| `docs/reference/gio/gio.rst` | gio: CLI utility for file operations, MIME types, mounting, resources |
| `docs/reference/gio/glib-compile-resources.rst` | glib-compile-resources: compile resource XML into binary/C source |
| `docs/reference/gio/glib-compile-schemas.rst` | glib-compile-schemas: compile GSettings XML schemas into binary |
| `docs/reference/gio/gresource.rst` | gresource: list, extract, inspect GResource bundles |
| `docs/reference/gio/gsettings.rst` | gsettings: CLI for getting/setting/monitoring GSettings keys via D-Bus |

### GLib Documentation (`docs/reference/glib/`)

| File | Description |
|------|-------------|
| `docs/reference/glib/programming.md` | Writing GLib apps: memory policy, UTF-8, threading, security for setuid |
| `docs/reference/glib/building.md` | Building GLib with Meson: dependencies, configuration, platform requirements |
| `docs/reference/glib/compiling.md` | Compiling GLib apps: pkg-config, deprecation warnings, header inclusion |
| `docs/reference/glib/running.md` | Runtime: environment variables, locale settings, GDB macros, SystemTap probes |
| `docs/reference/glib/data-structures.md` | Data structures: arrays, hash tables, linked lists, queues, binary trees, scalable lists |
| `docs/reference/glib/error-reporting.md` | GError: reporting errors, error domains/codes, propagation best practices |
| `docs/reference/glib/file-utils.md` | File utilities: path building, temp files, file content reading/writing |
| `docs/reference/glib/goption.md` | Command-line option parser: GOption entries, short/long options, option groups |
| `docs/reference/glib/gvariant-format-strings.md` | GVariant format strings: type conversions for g_variant_new()/g_variant_get() |
| `docs/reference/glib/gvariant-text-format.md` | GVariant text format: printing/parsing booleans, strings, numbers, tuples, arrays |
| `docs/reference/glib/host-utils.md` | Hostname utilities: IDN conversion between Unicode and ASCII |
| `docs/reference/glib/i18n.md` | Internationalization: gettext(), translation domains, _() / C_() / Q_() macros |
| `docs/reference/glib/logging.md` | Structured logging: g_log_structured(), log domains, levels, output destinations |
| `docs/reference/glib/macros.md` | Preprocessor macros: platform detection, math, structure access, compiler attributes, versioning |
| `docs/reference/glib/main-loop.md` | Main loop: MainContext, MainLoop, event sources, priorities, memory management |
| `docs/reference/glib/markup.md` | GMarkup parser: simple XML subset for config/data files |
| `docs/reference/glib/memory.md` | Memory allocation: struct/block/stack/aligned allocations and free functions |
| `docs/reference/glib/memory-slices.md` | GSlice allocator (deprecated 2.76): space-efficient memory blocks |
| `docs/reference/glib/misc-utils.md` | Misc utilities: app name, system dirs, OS info, path manipulation, size formatting |
| `docs/reference/glib/numerical.md` | Mathematical constants and IEEE 754 floating-point unions |
| `docs/reference/glib/random.md` | Mersenne Twister PRNG: non-cryptographic random generation with seeding |
| `docs/reference/glib/reference-counting.md` | Reference counting: grefcount, gatomicrefcount, RcBox types |
| `docs/reference/glib/resources.md` | How to file bug reports, submit contributions, and discuss GLib features |
| `docs/reference/glib/shell.md` | Shell utilities: shell_quote, shell_unquote, shell_parse_argv |
| `docs/reference/glib/spawn.md` | Process spawning: g_spawn_*() family, sync/async creation, child watches |
| `docs/reference/glib/string-utils.md` | String utilities: creation, duplication, formatting, ASCII ops, whitespace, array builders |
| `docs/reference/glib/testing.md` | Unit testing: test cases, fixtures, suites, g_test_add(), g_assert_cmp*() |
| `docs/reference/glib/threads-deprecated.md` | Deprecated thread primitives: creation, configuration, locking (historical reference) |
| `docs/reference/glib/threads.md` | Threading: GThread, mutexes, condition variables, thread safety |
| `docs/reference/glib/types.md` | Basic types: booleans, gint/guint, fixed-width int, float, arch-sized types |
| `docs/reference/glib/unicode.md` | Unicode: character classification, case conversion, normalization, collation, encodings |
| `docs/reference/glib/unix.md` | Unix utilities: file descriptors, pipes, signals, poll sources, user database |
| `docs/reference/glib/uuid.md` | UUID support: validation and version 4 generation |
| `docs/reference/glib/version.md` | Version info: compile-time/run-time version checking, deprecation, compatibility |
| `docs/reference/glib/warnings.md` | Warnings and assertions: g_return_*_fail macros, output, debugging |
| `docs/reference/glib/windows.md` | Windows utilities: Unix emulation, Windows version checks, locale filenames |
| `docs/reference/glib/atomic.md` | Atomic access: compiler macros for integers/pointers with memory barriers |
| `docs/reference/glib/auto-cleanup.md` | Auto-cleanup macros: automatic cleanup on scope exit, custom cleanup functions |
| `docs/reference/glib/base64.md` | Base64: encoding/decoding, incremental processing, in-place decoding |
| `docs/reference/glib/character-set.md` | Character sets: UTF-8 ↔ file system encoding conversion |
| `docs/reference/glib/checked-math.md` | Checked math: overflow-safe addition/multiplication for unsigned integers |
| `docs/reference/glib/conversion-macros.md` | Type conversions: pointer↔integer, byte order (host↔network) |
| `docs/reference/glib/cross-compiling.md` | Cross-compiling: cross file config, platform-specific properties |
| `docs/reference/glib/datalist-and-dataset.md` | Keyed data: associate data with objects via strings/Quarks, datasets |
| `docs/reference/glib/gvariant-specification-1.0.rst` | GVariant type system and serialization: D-Bus-compatible format, Maybe type, framing offsets |

### GObject Documentation (`docs/reference/gobject/`)

| File | Description |
|------|-------------|
| `docs/reference/gobject/concepts.md` | Type system concepts: GType/GObject fundamentals, instantiation, memory, properties, signals, interfaces |
| `docs/reference/gobject/tutorial.md` | GObject tutorial: boilerplate, construction/destruction, virtual methods, interfaces, signals |
| `docs/reference/gobject/types.md` | GType API: static/dynamic registration, type limits, naming, GOBJECT_DEBUG |
| `docs/reference/gobject/signals.md` | Signals: handlers, emissions (5 stages), user data memory management |
| `docs/reference/gobject/gvalue.md` | GValue: generic typed value container, initialization, operations, type transformation |
| `docs/reference/gobject/boxed.md` | Boxed types: G_DEFINE_BOXED_TYPE, properties, reference counting |
| `docs/reference/gobject/enum-types.md` | Enum/flags: value lookup, property registration, string representation |
| `docs/reference/gobject/floating-refs.md` | Floating refs: GInitiallyUnowned, reference sinking, state management |
| `docs/reference/gobject/value-collection.md` | Value collection macros: G_VALUE_COLLECT for variadic GObject functions |

### GObject CLI Tools (`docs/reference/gobject/*.rst`)

| File | Description |
|------|-------------|
| `docs/reference/gobject/glib-genmarshal.rst` | glib-genmarshal: generate C marshallers for GLib closure callbacks |
| `docs/reference/gobject/glib-mkenums.rst` | glib-mkenums: parse C for enums, generate GType enumeration types |
| `docs/reference/gobject/gobject-query.rst` | gobject-query: display GObject type tree, iterate fundamental types |

### GLib CLI Tools (`docs/reference/glib/*.rst`)

| File | Description |
|------|-------------|
| `docs/reference/glib/glib-gettextize.rst` | glib-gettextize: prepare packages for i18n without intl/ subdirectory |
| `docs/reference/glib/gtester.rst` | gtester: run GLib unit tests with filtering, logging, XML reports |
| `docs/reference/glib/gtester-report.rst` | gtester-report (deprecated since 2.62): convert test XML to HTML, use TAP instead |

### GI Repository Documentation (`docs/reference/girepository/`)

| File | Description |
|------|-------------|
| `docs/reference/girepository/migrating-gi.md` | Migrate from GI to GIR: compatibility notes |
| `docs/reference/girepository/gi-compile-repository.rst` | gi-compile-repository: compile typelib repository |
| `docs/reference/girepository/gi-decompile-typelib.rst` | gi-decompile-typelib: decompile typelib files |
| `docs/reference/girepository/gi-inspect-typelib.rst` | gi-inspect-typelib: inspect typelib contents |

### GModule Documentation (`docs/reference/gmodule/`)

| File | Description |
|------|-------------|
| `docs/reference/gmodule/modules.md` | Dynamic module loading: load plugins, access symbols, lifecycle, refcounting |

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

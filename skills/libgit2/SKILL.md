---
name: libgit2
description: Guidance for libgit2 development. An up-to-date local clone of the libgit2 upstream repo is at /home/stewi/Dev/github.com/libgit2/libgit2 — ALWAYS use it as the reference for API information instead of system or vendored headers (which lack docs and may be outdated). Search the clone's headers (include/git2/*.h) for signatures, read docs/ for API docs and conventions, and check examples/ and tests/ for usage patterns. Target the latest APIs in the clone for new development. Use this whenever the user mentions git repositories, commits, branches, refs, trees, blobs, diffs, merges, checkouts, remotes, submodules, credentials, or any libgit2 API — even if they don't explicitly say "libgit2".
---

# libgit2

## Repository Location

```
/home/stewi/Dev/github.com/libgit2/libgit2
```

## Scope

This skill covers:

- **libgit2** — Portable C library implementing Git core operations: repositories, objects (commits, trees, blobs, tags), refs, branches, diffs, merges, checkouts, remotes, submodules, credentials, and more
- **Standard API** (`git2.h`) — Stable public API with `git_` prefix functions
- **Systems API** (`git2/sys/`) — Lower-level, less stable APIs for backend customization (backends for ODB, refdb, transport, credential, etc.)

## Setup

No special setup required. The repository at the path above is an **up-to-date local clone of the upstream source**, used as the primary reference for API information. Projects may compile against system-installed headers or vendor the library, but those headers lack documentation, may be outdated, and can be misleading.

**For all API questions — function signatures, conventions, patterns, best practices — consult the clone, not system or vendored headers.** The clone will always be the most current version. Target the latest APIs for new development; older versions are only relevant for legacy compatibility.

**When triggered, your first step should be searching the repository** for relevant headers, documentation, or usage examples before answering.

## Documentation Files

### Project Documentation (`docs/`)

| File | Description |
|------|-------------|
| `docs/api-stability.md` | API stability guarantees: standard APIs (`git2.h`) stable through major releases, systems APIs (`git2/sys`) through minor releases, ABI stability limited to minor releases with special changelog notation for breaking changes |
| `docs/buffers.md` | Memory ownership patterns: opaque objects use `_free` functions, structures use `_dispose` for internal data, `git_buf` strings must be initialized with `GIT_BUF_INIT` before use with buffer reuse support |
| `docs/changelog.md` | Release history documenting changes across versions (v1.7 through v1.9.0+), including new features like SHA256 support, shallow clones, OpenSSH integration, and bug fixes |
| `docs/checkout-internals.md` | Checkout algorithm: file categorization (unmodified, safe, dirty/missing, conflicts, untracked/ignored), five-phase checkout process, three iterators (baseline, target, workdir) |
| `docs/code_of_conduct.md` | Contributor Covenant Code of Conduct: community standards, acceptable/unacceptable behavior, enforcement procedures, reporting (libgit2@gmail.com) |
| `docs/coding-style.md` | C and CMake coding style: tab indentation (8 spaces), `git_` prefix naming, comment formatting, `goto out` error handling, strict ISO C90 compliance |
| `docs/contributing.md` | Contribution workflow: GPL v2 with linking exception license, GitHub PR process, commit message conventions (80-char wrap, scope prefix), test requirements, porting rules |
| `docs/conventions.md` | External API conventions: return value patterns (int error codes, out parameters first), object ownership rules, platform path handling, naming conventions, memory management guidelines |
| `docs/differences-from-git.md` | Key differences from core Git: path reporting conventions (trailing slash on .git paths), Windows junction point handling (treated as symlinks vs directories) |
| `docs/diff-internals.md` | Four-phase diff process (deltas, similarity detection, patch generation, formatting), core data structures (`git_diff_delta`, `git_diff_patch`, hunks, lines), diff drivers |
| `docs/error-handling.md` | POSIX-style error model: negative return codes, `git_error_last()` access, thread-local vs global error storage, propagation guidelines, special error classes (`GIT_EUSER`, `GIT_EPASSTHROUGH`) |
| `docs/fuzzing.md` | Fuzzing infrastructure using libFuzzer with clang: build requirements (sanitizer selection), target execution, coverage generation, standalone fuzzer mode |
| `docs/merge-df_conflicts.txt` | Merge conflict scenarios: 4-column table format (ancestor/ours/theirs vs workdir vs index), stage markers, file type indicators (D=deleted, D+=modified/deleted, D/F=fil/dir) |
| `docs/projects.md` | Starter projects for contributors: command enhancements, new Git command implementations, hooks API, ignore evaluation isolation, sparse checkout, textconv API |
| `docs/release.md` | Release process: full releases (6-month cadence), maintenance releases (backport fixes), security releases (latest two versions), version bumping, tagging, docurium documentation |
| `docs/threading.md` | Threading guidelines: most objects are single-threaded, error message thread-locality, WinCNG/WinHTTP thread-safety on Windows, CommonCrypto/SecureTransport on macOS, OpenSSL threading for HTTPS |
| `docs/troubleshooting.md` | Troubleshooting: CMake build failures, OpenSSL TLS backend detection (`-DUSE_HTTPS=OFF` cmake flag) |
| `docs/win32-longpaths.md` | Windows path length: `core.longpaths` configuration, affects working directory paths only (not repository or `.git` folder paths) |

### Root Documentation

| File | Description |
|------|-------------|
| `README.md` | Main project documentation: installation, build instructions, threading support, optional dependencies, language bindings, contribution guidelines |
| `SECURITY.md` | Security policy: supported versions (latest two releases), vulnerability reporting (security@libgit2.com) |

### Source Documentation

| File | Description |
|------|-------------|
| `src/README.md` | Source directory structure: `cli` (git-compatible CLI), `libgit2` (core library), `util` (shared utility library) |
| `src/cli/README.md` | CLI development: adding commands via entrypoints, prototyping in `cmd.h`, registering in `cli_cmds[]`, implementing `--help` options |
| `examples/README.md` | Examples demonstrating basic Git CLI emulation and simple API usage (CC0 public domain) |

### Build and Test Documentation

| File | Description |
|------|-------------|
| `tests/README.md` | Test framework: clar test framework, naming conventions (`test_<folder>_<name>`), memory leak checking (valgrind/leaks/WIN32_LEAKCHECK), `-s` option with `::` path separators |
| `script/api-docs/README.md` | API documentation generation: raw JSON API specs per version, reference documentation fragments for libgit2.org, language bindings support |
| `benchmarks/cli/README.md` | Benchmark testing: shell script benchmarks, cross-platform helpers, suite comparison, prepare scripts (`flush_disk_cache`, `create_random_file`, `create_text_file`) |

## API Headers

### Standard API (`include/git2/`)

| Header | Description |
|--------|-------------|
| `annotated_commit.h` | Annotated commits (commit + ref info, used for fetch/merge) |
| `apply.h` | Patch application (apply diffs to working directory or index) |
| `attr.h` | Git attributes (path-based attribute evaluation) |
| `blame.h` | Blame annotations (per-line commit history) |
| `blob.h` | Blob objects (file content storage and retrieval) |
| `branch.h` | Branch operations (list, create, delete, rename, tracking) |
| `buffer.h` | String buffers (`git_buf` for safe string handling) |
| `cert.h` | Certificate types (X.509, SSH host keys) |
| `checkout.h` | Checkout operations (tree to working directory) |
| `cherrypick.h` | Cherry-pick operations (apply commits from other branches) |
| `clone.h` | Clone operations (remote repository cloning) |
| `commit.h` | Commit objects (creation, traversal, metadata) |
| `common.h` | Common types and definitions |
| `config.h` | Configuration (reading/writing git config files) |
| `credential.h` | Credential abstractions (password, SSH key, username/password) |
| `credential_helpers.h` | Credential helper APIs |
| `cred_helpers.h` | Credential helper implementations |
| `deprecated.h` | Deprecated API definitions |
| `describe.h` | Git describe (tag-based commit descriptions) |
| `diff.h` | Diff generation and formatting (tree-to-tree, index-to-workdir) |
| `email.h` | Email generation (patch formatting for mailing) |
| `errors.h` | Error types and error handling |
| `experimental.h` | Experimental APIs (opt-in via `GIT_EXPERIMENTAL_API`) |
| `filter.h` | Content filters (line ending conversion, etc.) |
| `global.h` | Global initialization and shutdown |
| `graph.h` | Graph algorithms (merge-base, ancestry checks) |
| `ignore.h` | Ignore rules (`.gitignore` evaluation) |
| `index.h` | Index operations (staging, conflict resolution) |
| `indexer.h` | Pack indexer (download progress tracking) |
| `mailmap.h` | Mailmap (author/committer name mapping) |
| `merge.h` | Merge operations (tree merge, file merge, conflict analysis) |
| `message.h` | Message parsing and formatting |
| `net.h` | URL parsing and manipulation |
| `notes.h` | Git notes (metadata attached to objects) |
| `object.h` | Git object base type (type checking, casting) |
| `odb.h` | Object database (direct object access) |
| `odb_backend.h` | ODB backend interface (custom storage) |
| `oid.h` | Object IDs (SHA-1/SHA-256 hashes) |
| `pack.h` | Packfile operations |
| `patch.h` | Patch operations (diff patches, hunks, lines) |
| `pathspec.h` | Pathspec matching |
| `proxy.h` | Proxy configuration |
| `rebase.h` | Rebase operations |
| `refdb.h` | Reference database interface |
| `reflog.h` | Reflog operations (reference history) |
| `refs.h` | Reference operations (creation, iteration, symbolic refs) |
| `refspec.h` | Refspec parsing (fetch/push refspecs) |
| `remote.h` | Remote operations (fetch, push, remote management) |
| `repository.h` | Repository (opening, state, ODB access) |
| `reset.h` | Reset operations (soft, mixed, hard) |
| `revert.h` | Revert operations (reverse commits) |
| `revparse.h` | Revision parsing (`HEAD~2`, `v1.0..v2.0`, etc.) |
| `revwalk.h` | Revision walking (topological traversal, filtering) |
| `signature.h` | Signatures (author/committer identity) |
| `stash.h` | Stash operations (save, apply, pop) |
| `status.h` | Repository status (untracked, modified, staged files) |
| `stdint.h` | Standard integer types |
| `strarray.h` | String arrays |
| `submodule.h` | Submodule operations |
| `tag.h` | Tag objects (lightweight and annotated tags) |
| `trace.h` | Tracing/debugging support |
| `transport.h` | Transport layer (local, file, smart protocols) |
| `tree.h` | Tree objects (directory structures, entry iteration) |
| `types.h` | Core type definitions |
| `version.h` | Version information and compatibility macros |
| `worktree.h` | Multiple worktree support |

### Systems API (`include/git2/sys/`)

| Header | Description |
|--------|-------------|
| `alloc.h` | Custom memory allocator interface |
| `commit_graph.h` | Commit graph file support |
| `commit.h` | Low-level commit internals |
| `config.h` | Config backend interface |
| `credential.h` | Low-level credential internals |
| `cred.h` | Credential creation functions |
| `diff.h` | Low-level diff internals |
| `email.h` | Email internals |
| `errors.h` | Low-level error internals |
| `filter.h` | Filter backend interface |
| `hashsig.h` | Hash signature types |
| `index.h` | Low-level index internals |
| `mempack.h` | In-memory packfile support |
| `merge.h` | Low-level merge internals |
| `midx.h` | Multi-pack index support |
| `odb_backend.h` | ODB backend implementation interface |
| `openssl.h` | OpenSSL stream integration |
| `path.h` | Path manipulation utilities |
| `refdb_backend.h` | Refdb backend implementation interface |
| `refs.h` | Low-level ref internals |
| `remote.h` | Low-level remote internals |
| `repository.h` | Low-level repository internals |
| `stream.h` | Stream (TLS/SSL) interface |
| `transport.h` | Transport backend interface |

## Usage

When working with this codebase, consult the local documentation before guessing API behavior. Key areas to explore:

- `docs/` — Project documentation (API stability, conventions, error handling, threading)
- `include/git2/` — Standard API headers (stable, use for application development)
- `include/git2/sys/` — Systems API headers (for backend customization, less stable)
- `src/libgit2/` — Core library source code
- `src/util/` — Shared utility library
- `src/cli/` — Git-compatible command-line interface
- `examples/` — Example programs demonstrating basic API usage
- `tests/` — Test suite (useful for understanding usage patterns)
- `CMakeLists.txt` — Build configuration (CMake-based)

## Important

This skill is a **bare skeleton**. As you gain experience using libgit2:

1. **Update this skill** with key insights, patterns, and gotchas you encounter
2. **Document important files** you find useful beyond those listed above
3. **Record common pitfalls** (object ownership/lifetime, error handling patterns, threading constraints, buffer management)
4. **Note build system patterns** (CMake usage, optional dependencies like HTTPS/SSH, platform-specific configurations)
5. **Capture usage patterns** from `examples/` and `tests/` directories

The more this skill is populated with real-world knowledge, the more useful it becomes for future work.

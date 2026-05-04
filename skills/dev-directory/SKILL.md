---
name: dev-directory
description: Guidelines for using the Dev directory. Use this when cloning or locating git repositories.
---

# Dev Directory

The `~/Dev` directory is the standard location for development repositories.

## Purpose

All git repositories should be cloned to `~/Dev` to maintain a consistent development environment.

## Directory Structure

Repositories are organized by their URL structure:

```
~/Dev/
├── github.com/
│   ├── user/
│   │   └── repo
│   └── another-user/
│       └── another-repo
└── gitlab.com/
    └── group/
        └── project
```

## URL to Path Mapping

| URL                                    | Local Path                       |
| -------------------------------------- | -------------------------------- |
| `https://github.com/user/repo.git`     | `~/Dev/github.com/user/repo`     |
| `https://gitlab.com/group/project.git` | `~/Dev/gitlab.com/group/project` |
| `git@github.com:user/repo.git`         | `~/Dev/github.com/user/repo`     |

The domain becomes the first directory, and the path from the URL is preserved.

## When Cloning Repositories

Always clone to `~/Dev` using the structure above. For example:

```bash
# Clone to the correct location
git clone https://github.com/user/repo ~/Dev/github.com/user/repo
```

## When Locating Repositories

Before cloning, check if the repository already exists:

```bash
# Search for a repository by name
find ~/Dev -type d -name "<repo-name>" -exec test -d "{}/.git" \; -print

# Or search by URL pattern
find ~/Dev -type d -name ".git" -exec sh -c 'cd "$(dirname "{}")" && git remote get-url origin' \; 2>/dev/null | grep "<pattern>"
```

## Custom Location

If needed, the `DEV_DIRECTORY` environment variable can override `~/Dev`:

```bash
export DEV_DIRECTORY=/custom/path
```

Then all paths above use `$DEV_DIRECTORY` instead of `~/Dev`.

---
name: c23-development
description: C23 development best practices. Use when developing C23 code.
---

# C23 Development

## Null pointers

**Always use `nullptr` instead of `NULL`.**
`nullptr` is a C23 built-in.

**Omit null comparisons to improvie readability.**
Use `if (ptr)` instead of `if (ptr != nullptr)`.
Use `if (!ptr)` instead of `if (ptr == nullptr)`.


## Boolean
**Always use `bool`, `true` and `false` instead of `_Bool`, `TRUE` and `FALSE`.**
`bool`, `true` and `false` are built-in and `stdbool.h` is depreciated.

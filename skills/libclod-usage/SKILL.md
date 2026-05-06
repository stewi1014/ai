---
name: libclod-usage
description: libclod development. Use this skill when working with (not on) libclod. libclod headers have a path like clod/<header>.h or clod/<dir>/<header>.h.
---

# libclod

This skill provides guidance for developing code using the libclod library.

## ⚠️ Critical: libclod Replaces libc

**libclod is NOT a wrapper around libc - it is a complete replacement for libc's string and I/O facilities.**

- **Never use `printf`, `sprintf`, `snprintf`, `fprintf`, `sprintf`, or any stdio.h functions** - they are unavailable
- **Never use `sprintf`, `snprintf`, or `vsprintf`** - use `clod_string_format` instead
- **Never use `atoi`, `atol`, `atoll`, `strtol`, `strtoul`, `strtoll`** - use `clod_string_get_int`, `clod_string_get_uint`
- **Never use `itoa`, `ltoa`, `lltoa`** - use `clod_string_put_int`, `clod_string_put_uint`
- **Never use `malloc`, `free`, `calloc`, `realloc`** - use clod's memory management
- **Never use `strcmp`, `strncmp`, `strcpy`, `strncpy`, `strcat`, `strncat`** - use clod_string functions
- **Never use `strlen`, `strchr`, `strstr`, `strtok`** - use clod_string functions
- **Never use `vsnprintf`** - use `clod_string_vformat` instead

When writing code that outputs strings or formats values, you MUST use libclod's string API instead of libc equivalents.

## String and Format API

### Formatting Strings

Use `clod_string_format` for formatted output - this replaces `printf`, `sprintf`, `snprintf`:

```c
struct clod_string str = CLOD_STRING_NEW(1024);
clod_string_format(
    &str,
    CLOD_STRING_C("int: %i, unsigned: %u, u64: %Xu64, i32: %xi32, str: %str, ptr: %ptr"),
    -123456789, 123456789, ~UINT64_C(0), -15, CLOD_STRING_C("hello"), (void*)0x1a2b2c2d2e2f6
);
```

For variable arguments, use `clod_string_vformat`:

```c
clod_string_vformat(&str, CLOD_STRING_C("%str: %i"), args);
```

### String Operations

- **Concatenation**: `clod_string_cat(&dst, src)` - replaces `strcat`
- **Insertion**: `clod_string_insert(&dst, src)` - inserts at current position
- **Comparison**: `clod_string_cmp(str1, str2)` - returns 0 if equal, replaces `strcmp`
- **Creation from C string**: `clod_string_from_cstr(const char *cstr)`
- **Character I/O**: `clod_string_put_char(&str, c)` and `clod_string_get_char(&str)`, `clod_string_peek_char(str)`
- **Find/Contains**: `clod_string_contains(str, elem)` and `clod_string_find(str, char, occurrence)`

### Numeric Conversion

- **To string**: `clod_string_put_int(&dst, val, alphabet, radix, width, padding)` and `clod_string_put_uint(&dst, val, ...)`
- **From string**: `clod_string_get_int(&str, ...)` and `clod_string_get_uint(&str, ...)`
- **Double**: `clod_string_put_double(&dst, val, ...)` and `clod_string_get_double(&str, ...)`

### Parsing

Use `clod_string_parse` and `clod_string_vparse` for formatted input - these are reverse operations of `clod_string_format`:

```c
clod_string_parse(str, CLOD_STRING_C("int: %i, str: %str"), &value, &str_out);
```

## Format Specifiers

| Type                   |     Specifier |
| :--------------------- | ------------: |
| `int`                  |           `i` |
| `unsigned int`         |           `u` |
| `long`                 |           `l` |
| `unsigned long`        |          `ul` |
| `long long`            |          `ll` |
| `unsigned long long`   |         `ull` |
| `int32_t`              |         `i32` |
| `uint32_t`             |         `u32` |
| `int64_t`              |         `i64` |
| `uint64_t`             |         `u64` |
| `size_t`               |        `size` |
| `ptrdiff_t`            |     `ptrdiff` |
| `void *`               | `ptr` / `mem` |
| `double`               |           `d` |
| `struct clod_string *` |         `str` |
| C string               |           `s` |

---
name: code-taste
description: Code taste for writing, changing, reviewing code.
---

# Code taste

Rules and guidance on how to write code.

## Rules

- Prefer plain functions and data. Return values instead of mutating inputs or shared state.
- Keep code explicit. Declare the type on variables, and the return type on functions.
- Give each piece of data one type and one source of truth. Reuse or derive the existing type before declaring a new one.
- Add an abstraction only when it has three real uses.
- Delete dead code, unused exports, unused files and packages.
- Ask whether a new dependency is needed before adding it.
- When you fix a pattern, find and fix other places it occurs.
- Write code that is easy to understand and explain.

## Code patterns to avoid

- Passthrough wrappers that only forward to another function or type.
- Aliases, shims and re-exports kept "just in case".
- Casting to get a type: `as`, `satisfies` or `as const` where the variable should just declare its type.
- Generics and clever type helpers where a concrete type works.
- Duplicated or derived fields kept in sync by hand.
- Useless code: unused variables, useless renames, assignments, spreads and `catch` blocks that only rethrow, unreachable code, empty blocks.
- Namespace imports (`import * as x`).
- Leftover `console.log`, `debugger` and `var`.
- `@ts-ignore`, and `@ts-expect-error` used to silence a real error.
- Redundant generic constraints such as `<T extends unknown>`.

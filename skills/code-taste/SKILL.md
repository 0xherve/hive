---
name: code-taste
description: Code taste for writing, changing, reviewing code.
---

# Code taste

Rules and guidance on how to write code.

## Rules

- Write code that is easy to understand and explain.
- Prefer plain functions and data. Return values instead of mutating inputs or shared state.
- Keep code explicit. Declare the type on variables, and the return type on functions.
- Give each piece of data one type and one source of truth. Reuse or derive the existing type before declaring a new one.
- Add an abstraction when there are more than 2 real uses.
- Delete dead code, unused exports, unused files and packages.
- When you fix a bad coding pattern, find and fix other places it occurs.
- Follow established conventions and libraries. 
- No unnecessary dependencies, but don't hand-roll what a well-known package already does.
- Don't be afraid to use a new library if it offers a clear upgrade like speed, safety or maintainability.

## Code patterns to avoid

- Passthrough wrappers that only forward to another function or type.
- Aliases, shims, re-exports, code and packages kept "just in case".
- Casting to get a type: `as`, `satisfies` or `as const` where the variable should just declare its type.
- Generics and clever type helpers where a concrete type works.
- Duplicated or derived fields kept in sync by hand.
- Useless code: unused variables, useless renames, assignments, spreads and `catch` blocks that only rethrow, unreachable code, empty blocks.
- Namespace imports (`import * as x`).
- Leftover `console.log`, `debugger` and `var`.
- `@ts-ignore`, and `@ts-expect-error` used to silence a real error.
- Redundant generic constraints such as `<T extends unknown>`.

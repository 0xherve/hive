---
name: correct
description: "Find the causes of common mistakes agents keep making and suggest solutions"
disable-model-invocation: true
---

# Correct

The user keeps correcting agents for the same mistakes. Find the root causes and suggest solutions to prevent this from happening again.

Find the mistakes agents keep repeating in this repo and make each one impossible. Try architecture first, then types, then a lint whose error names the fix, then a test, and write docs last. Prove each check fails on a real past mistake.

Assume every contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles. Design the repo so a change that looks right from one file is right for the whole repo.

## Find the mistake classes

First, read the operator's corrections in the current conversation, then recent commits, reverts, review comments, agent instruction files, comments that explain workarounds, and past agent sessions. Usual places are Claude Code `~/.claude/projects/**/*.jsonl`, Pi `~/.pi/agent/sessions/`, and opencode `~/.local/share/opencode/opencode.db` (table `session_message`, read with `sqlite3 -readonly`). Count only messages the user typed, not tool output or system-injected text. Scan with grep or jq and never load a whole session. Small fast subagents can do the scan. Group the mistakes into classes. A class counts once it has happened twice, even across separate sessions.

## Fix each class at the highest level that works

1. **Eliminate it with architecture.** Give each piece of state one owner and each task one supported way. Hide internals so the wrong import fails. Replace hand-synced lists with one source of truth. Delete old ways and dead code an agent would copy.
2. **Enforce it with types so the bad state can't be written.** If bad code still compiles, add a lint or CI check whose error names the file, type, or function to use instead. If the pattern is already common, fail only when a change adds more.
3. **Test the behavior,** only where the project already has tests or the user asks. Fix or delete any test that still passes when the behavior it checks breaks, or that fails when only the internals change.
4. **Write docs or agent rules last, only for judgment calls.** Nothing fails when an agent skips them.

When the mistake is agent behavior rather than code, use the same order. First a mechanical block, such as a hook or a permission deny rule. Then structure in the agent frontmatter, such as `tools`, `disallowedTools`, or `model`. A prose rule in an agent or system prompt comes last.

## Fix and prove

Then fix the most frequent classes now, one change per mistake class, which the user reviews and commits. Prove each new check fails on a real past mistake. Run the same command locally and in CI. Exceptions go on the offending line with a reason, an expiry date, and a human's approval.

## Keep the rule table

Last, keep a table in the agent instruction file, or the setup repo's one for an agent setup, that pairs each rule with what enforces it. When the operator corrects you, fix the mistake and add the rule. If the rule was already there and nothing enforces it, that's a repeat, so fix it at the highest level in the same change. Drop a rule once its mistake can't happen.

**Reply:** each class with its evidence, the level you picked, and why a higher level didn't work. Cite the commits and files themselves, one plain sentence per point.

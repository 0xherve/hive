#!/usr/bin/env bash
# PreToolUse hook: block agents from staging, stashing, committing or pushing. The user does these.
[ "${HIVE_ALLOW_GIT:-}" = "1" ] && exit 0
cmd=$(jq -r '.tool_input.command // empty')
if printf '%s' "$cmd" | grep -Eq '(^|[;&|(`[:space:]])git([[:space:]]+(-C|-c)[[:space:]]+[^[:space:]]+|[[:space:]]+--?[A-Za-z-]+(=[^[:space:]]+)?)*[[:space:]]+(add|stash|commit|push)([[:space:]]|$)'; then
  echo "Blocked: the user stages, stashes, commits and pushes. Tell them the changes are ready and list the changed files." >&2
  exit 2
fi
exit 0

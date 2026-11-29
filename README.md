# Hive

Hive is a coordinator-and-subagents setup for coding agents. You talk to a coordinator. It plans the work with you and waits for your "go on". Then it hands edits to a worker and checks to a reviewer. Skills come with it. It runs in Claude Code, Pi and opencode.

Sessions start plain. Hive mode is something you switch on:

| Tool | Turn Hive on |
| :- | :- |
| Claude Code | `claude --agent hive:coordinator` |
| Pi | `pi --hive`, or `/hive` inside a session to toggle |
| opencode | Pick the `coordinator` agent |

## Install

**Claude Code**

```
/plugin marketplace add polimath-labs/hive
/plugin install hive@polimath-labs
```

Then run `/reload-plugins`.

**Recommended settings**

Optional settings for `~/.claude/settings.json`:

```json
{
  "attribution": false,
  "permissions": { "deny": ["Agent(fork)"] }
}
```

- `attribution: false` keeps AI attribution out of commits and PRs.
- `Agent(fork)` deny makes the coordinator spawn fresh subagents instead of forks.

**Pi**

```
pi install git:github.com/polimath-labs/hive
```

**opencode** (untested)

```
opencode plugin add github:polimath-labs/hive
```

## Agents

| Agent | What it does |
| :- | :- |
| `coordinator` | Plans with you, recaps before any change, delegates, and reports what each subagent did. |
| `worker` | Does one task inside the files its brief names. Runs your checks and reports with evidence. |
| `reviewer` | Reads a change and reports ranked findings with `path:line`. Never edits. |
| `explore` | Read-only search and data mining. Reports paths and counts. |

## Skills

| Skill | What it does |
| :- | :- |
| `writing` | Rules for any text people read. Also re-explains the last message in plain words. |
| `bro` | Restates the last message in plain words. |
| `interview` | Questions you in rounds, only on decisions that change the work, then summarizes for you to confirm. |
| `design` | Default visual taste for UI, pages and HTML reports. |
| `code-taste` | Code taste: less code, reuse first, minimal scope. |
| `correct` | Finds the mistakes agents keep repeating and adds a type, lint or test that fails on each. |

## Git

Agents never commit, push or stage. You do, and the coordinator gives you the commit message.

## Pi extras

- Subagents need Linux with a user systemd instance.
- Running subagents show in a widget below the editor. `/tasks` inspects them and stops running ones.
- `AskUserQuestion`: Pi's question tool, used by the coordinator and the `interview` skill.
- Subagents get the `web` tool too.

## Web search

Pi ships a `web` tool (search and read) backed by Jina. Reading works without a key. Search needs `JINA_API_KEY` (env var).

Claude Code and opencode use their built-in web tools.

## Credits

- `bro`, `correct` and `writing` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, under the MIT License.
- `interview` is adapted from [grill-me](https://github.com/mattpocock/skills) by Matt Pocock, under the MIT License.
- `code-taste` reuses ideas from the same repo; the text is rewritten.
- The opencode adapter is adapted from [multi-harness-plugin-template](https://github.com/DanielHou315/multi-harness-plugin-template).

See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## License

MIT

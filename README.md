# Hive

Hive is a system prompt, a coordinator with subagents, and a set of skills. It works in Claude Code, Pi and opencode.

Sessions start plain with the system prompt. **Hive mode is opt-in.** In Hive mode you talk to a coordinator. It plans the work with you and waits for your "go on". Then it hands edits to a worker and checks to a reviewer.

## Install

Install the plugin in each tool you use. The plugin adds the agents and skills. Then download the system prompt.

**Claude Code**

```
claude plugin marketplace add 0xherve/hive
claude plugin install hive@0xherve
```

Inside a session, run `/plugin marketplace add 0xherve/hive` and `/plugin install hive@0xherve`, then `/reload-plugins`.

**Pi**

```
pi install git:github.com/0xherve/hive
```

**opencode** (untested)

```
opencode plugin add github:0xherve/hive
```

### System prompt

Download [SYSTEM.md](https://github.com/0xherve/hive/blob/main/SYSTEM.md) to the tool's system prompt file. **This overwrites the file if it exists.** Back up yours first.

| Tool | Command |
| :- | :- |
| Claude Code | `curl -fsSL --create-dirs https://raw.githubusercontent.com/0xherve/hive/main/SYSTEM.md -o ~/.claude/CLAUDE.md` |
| Pi | `curl -fsSL --create-dirs https://raw.githubusercontent.com/0xherve/hive/main/SYSTEM.md -o ~/.pi/agent/SYSTEM.md` |
| opencode | `curl -fsSL --create-dirs https://raw.githubusercontent.com/0xherve/hive/main/SYSTEM.md -o ~/.config/opencode/AGENTS.md` |

### Update

| Tool | Command |
| :- | :- |
| Claude Code | `claude plugin marketplace update 0xherve`, then `claude plugin update hive@0xherve` |
| Pi | `pi update git:github.com/0xherve/hive` |
| opencode | `opencode plugin update` |

Run the `curl` command again to update the system prompt. Restart the tool to apply a Claude Code update.

## Turn on Hive mode

| Tool | Command |
| :- | :- |
| Claude Code | `claude --agent hive:coordinator` |
| Pi | `pi --hive`, or `/hive` inside a session to toggle |
| opencode | Pick the `coordinator` agent |

## Agents

| Agent | What it does |
| :- | :- |
| `coordinator` | Plans with you and waits for your "go on" before any change. Delegates the work and tells you what each subagent found. |
| `worker` | Does one task inside the files its brief names. Runs the project's checks and reports with evidence. |
| `reviewer` | Reviews a change and reports ranked findings with `path:line`. Never edits. |
| `explore` | Read-only search and data mining. Reports paths and counts. |

## Skills

| Skill | What it does |
| :- | :- |
| [`writing`](skills/writing/SKILL.md) | Rules for text people read, and the AI writing patterns to avoid. |
| [`bro`](skills/bro/SKILL.md) | Restates the last message in plain words. You invoke it. |
| [`interview`](skills/interview/SKILL.md) | Asks about decisions in rounds through the question tool, then summarizes for you to confirm. |
| [`design`](skills/design/SKILL.md) | Default visual taste for UI, pages and HTML reports. The project's own design system wins. |
| [`code-taste`](skills/code-taste/SKILL.md) | Rules for writing and reviewing code. The worker and reviewer load it. |
| [`correct`](skills/correct/SKILL.md) | Finds mistakes agents repeat and makes each one fail a type, lint or test. You invoke it. |

## Pi notes

- Subagents need Linux with a user systemd instance.
- Running subagents show in a widget. `/tasks` inspects them and stops running ones.
- `AskUserQuestion` is Pi's question tool. The coordinator and the `interview` skill use it.
- The `web` tool reads pages and searches. Search needs the `JINA_API_KEY` environment variable. Subagents can use `web`.

## Recommended Claude settings

Optional settings for `~/.claude/settings.json`:

```json
{
  "attribution": false,
  "permissions": { "deny": ["Agent(fork)"] }
}
```

- `attribution: false` keeps AI attribution out of commits and PRs.
- `Agent(fork)` deny makes the coordinator spawn fresh subagents instead of forks.

## Credits

- `bro`, `correct` and `writing` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, under the MIT License.
- `interview` is adapted from [grill-me](https://github.com/mattpocock/skills) by Matt Pocock, under the MIT License.
- `code-taste` reuses ideas from the same repo. The text is rewritten.

See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## License

[MIT](LICENSE)

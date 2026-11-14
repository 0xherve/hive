# hive

Hive is how we run Claude Code at Polimath Labs. You talk to a coordinator. It thinks the work through with you and waits for your "go on". Then it hands the edits to a worker and the checks to a reviewer. Four small skills come with it, plus a hook that leaves every git write to you.

It's deliberately small. Take it as a starting point and add what you need.

## Setup

1. Install the plugin. Run this inside Claude Code:

   ```
   /plugin marketplace add polimath-labs/hive
   /plugin install hive@polimath-labs
   ```

2. Merge these settings into `~/.claude/settings.json`. Plugins can't set them for you.

   ```json
   {
     "agent": "hive:coordinator",
     "attribution": false,
     "permissions": {
       "deny": ["Agent(fork)"]
     }
   }
   ```

   | Setting | What it does |
   | :- | :- |
   | `agent` | Makes the coordinator your main agent. To try it for one session first, skip this and run `claude --agent hive:coordinator`. |
   | `attribution` | Drops the Co-Authored-By trailer and the "Generated with" line from commits and pull requests. |
   | `permissions.deny` | Blocks forked subagents, so every subagent starts with a fresh context and only the brief it was given. |

3. Install `jq` if you don't have it. The git hook needs it.

4. Run `/reload-plugins` or start a new session.

## What you get

### Agents

| Agent | What it does |
| :- | :- |
| `hive:coordinator` | Plans the work with you and recaps it before any change. Delegates the legwork, flags risks and anything that could be simpler, and reports what each subagent did. |
| `hive:worker` | Does one task inside the files its brief names. Runs your typecheck or build, rereads its diff, and reports with evidence. |
| `hive:reviewer` | Reads a change and reports ranked findings with `path:line`. Never edits. |

The coordinator picks a model for each subagent: a small fast one for bulk reading, a mid-size one for changes and reviews.

### Skills

| Skill | Run it with | What it does |
| :- | :- | :- |
| `interview` | `/hive:interview` | Questions you in rounds, only on decisions that change what gets built, then writes a summary for you to confirm. |
| `bro` | `/hive:bro` | Restates Claude's last message in plain words. |
| `unslop` | used automatically | Strips AI tells from anything people will read. |
| `correct` | `/hive:correct` | Finds the mistakes agents keep repeating in a repo and adds a type, lint or test that makes each one fail. |

### Git hook

Agents can't run `git add`, `git stash`, `git commit` or `git push`. They tell you the changes are ready, and you review and commit them yourself.

To let agents run them, set `HIVE_ALLOW_GIT=1` in your shell, or add it to `~/.claude/settings.json`:

```json
{
  "env": { "HIVE_ALLOW_GIT": "1" }
}
```

## Turning things off

- Back to the default main agent: remove `"agent"` from your settings.
- The whole plugin: `/plugin disable hive@polimath-labs`.

## More skills

Hive ships only the skills we use every day. For more:

- [mattpocock/skills](https://github.com/mattpocock/skills): planning, specs and tickets.
- [poteto's pstack](https://github.com/cursor/plugins/tree/main/pstack): engineering principles and writing.
- [emilkowalski/skills](https://github.com/emilkowalski/skills): design and UI.

## Credits

- `bro`, `correct` and `unslop` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, under the MIT License. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
- `interview` is inspired by Matt Pocock's [grill-me](https://github.com/mattpocock/skills).

## License

MIT

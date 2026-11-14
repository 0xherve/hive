# Polimath Labs agent plugins

The plugins we use to work with coding agents at Polimath Labs. Each one lives in its own folder under `plugins/`.

## Install

In Claude Code, add the marketplace once:

```
/plugin marketplace add polimath-labs/hive
```

Then install any plugin from it by name, such as `/plugin install hive@polimath-labs`.

## Plugins

| Plugin | What it does |
| :- | :- |
| [hive](plugins/hive) | A coordinator that plans the work with you and delegates it to worker and reviewer agents. Comes with four skills and a hook that leaves every git write to you. |

## License

MIT. Some skills are adapted from other projects under their own licenses. Each plugin lists them in its `THIRD-PARTY-NOTICES.md`.

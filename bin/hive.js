#!/usr/bin/env node
import { spawn } from "node:child_process";
import { lstat, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { isCancel, multiselect } from "@clack/prompts";
import which from "which";

const flags = "[--claude] [--opencode] [--pi]";
const usage = `Usage: hive install [--force] ${flags} | hive update ${flags}`;

function getTools(home) {
  return [
    {
      binary: "claude",
      target: join(home, ".claude", "CLAUDE.md"),
      install: [
        ["claude", "plugin", "marketplace", "add", "0xherve/hive", "-s", "user"],
        ["claude", "plugin", "install", "hive@0xherve", "-s", "user", "-y"],
      ],
      update: [
        ["claude", "plugin", "marketplace", "update", "0xherve"],
        ["claude", "plugin", "update", "hive@0xherve", "-s", "user", "-y"],
      ],
    },
    {
      binary: "pi",
      target: join(home, ".pi", "agent", "SYSTEM.md"),
      install: [["pi", "install", "git:github.com/0xherve/hive"]],
      update: [["pi", "update", "git:github.com/0xherve/hive"]],
    },
    {
      binary: "opencode",
      target: join(home, ".config", "opencode", "AGENTS.md"),
      install: [["opencode", "plugin", "add", "github:0xherve/hive"]],
      update: [["opencode", "plugin", "update"]],
    },
  ];
}

function exists(path) {
  return lstat(path).then(
    () => true,
    () => false,
  );
}

async function writePrompt(target, system) {
  if (await exists(target)) await unlink(target);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, system);
}

function exitCode(command) {
  return new Promise((resolve) => {
    const proc = spawn(command[0], command.slice(1), { stdio: "inherit" });
    proc.on("error", () => resolve(1));
    proc.on("close", (code) => resolve(code ?? 1));
  });
}

async function run(command) {
  const code = await exitCode(command);
  if (code !== 0) process.stderr.write(`hive: failed (exit ${code}): ${command.join(" ")}\n`);
  return code === 0;
}

async function selectTools(tools, values) {
  const found = new Set();
  for (const tool of tools) if (await which(tool.binary, { nothrow: true })) found.add(tool.binary);

  const flagged = tools.filter((tool) => values[tool.binary]);
  if (flagged.length > 0) {
    const missing = flagged.filter((tool) => !found.has(tool.binary));
    if (missing.length === 0) return flagged;
    process.stderr.write(`hive: not found on PATH: ${missing.map((t) => t.binary).join(", ")}\n`);
    return null;
  }

  if (!(process.stdin.isTTY && process.stdout.isTTY)) {
    for (const tool of tools) {
      if (!found.has(tool.binary))
        process.stdout.write(`Skipping ${tool.binary}: not found on PATH\n`);
    }
    const detected = tools.filter((tool) => found.has(tool.binary));
    process.stdout.write(`Selected: ${detected.map((t) => t.binary).join(", ")}\n`);
    return detected;
  }

  const picked = await multiselect({
    message: "Select tools",
    required: false,
    initialValues: [...found],
    options: tools.map((tool) => ({
      value: tool.binary,
      label: tool.binary,
      hint: found.has(tool.binary) ? undefined : "not installed",
      disabled: !found.has(tool.binary),
    })),
  });
  if (isCancel(picked)) return null;
  return tools.filter((tool) => picked.includes(tool.binary));
}

async function main() {
  const allTools = getTools(homedir());
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      force: { type: "boolean", default: false },
      ...Object.fromEntries(allTools.map((tool) => [tool.binary, { type: "boolean" }])),
    },
  });
  const command = positionals[0];
  if (command !== "install" && command !== "update") {
    process.stderr.write(`${usage}\n`);
    return 1;
  }

  const tools = await selectTools(allTools, values);
  if (!tools) return 1;
  if (tools.length === 0) {
    process.stderr.write("Nothing selected\n");
    return 1;
  }

  if (command === "install" && !values.force) {
    const taken = [];
    for (const tool of tools) if (await exists(tool.target)) taken.push(tool.target);
    if (taken.length > 0) {
      process.stderr.write(
        `Already exist:\n${taken.join("\n")}\nRerun with --force to overwrite.\n`,
      );
      return 1;
    }
  }

  const system = await readFile(new URL("../SYSTEM.md", import.meta.url), "utf8");
  for (const tool of tools) {
    await writePrompt(tool.target, system);
    process.stdout.write(`Wrote ${tool.target}\n`);
    for (const step of tool[command]) if (!(await run(step))) return 1;
  }
  return 0;
}

process.exit(await main());

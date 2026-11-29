import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Plugin } from "@opencode/plugin";
import { parse } from "yaml";

const HERE = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));
const ROOT = path.dirname(HERE);

const PERMISSIONS = {
  read: ["Read"],
  grep: ["Grep"],
  glob: ["Glob"],
  shell: ["Bash"],
  edit: ["Edit", "MultiEdit", "Write"],
  webfetch: ["WebFetch"],
  websearch: ["WebSearch"],
  subagent: ["Agent"],
};

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

function parseMarkdown(file) {
  const text = fs.readFileSync(file, "utf8");
  const match = text.match(FRONTMATTER);
  return {
    data: match ? (parse(match[1]) ?? {}) : {},
    body: text.slice(match?.[0].length ?? 0).trim(),
  };
}

function names(value) {
  return typeof value === "string" ? value.split(",").map((name) => name.trim()) : undefined;
}

function withSkills(prompt, skills = []) {
  const list = skills.map((name) => name.replace(/^hive:/, ""));
  if (list.length === 0) return prompt;
  const line =
    list.length === 1
      ? `Load the ${list[0]} skill before starting.`
      : `Load these skills before starting: ${list.join(", ")}.`;
  return `${prompt}\n\n${line}`;
}

function toPermission(data) {
  const allowed = names(data.tools);
  const denied = names(data.disallowedTools) ?? [];
  const permission = [];
  for (const [key, claude] of Object.entries(PERMISSIONS)) {
    const blocked = claude.some((name) => denied.includes(name));
    const missing = allowed !== undefined && !claude.some((name) => allowed.includes(name));
    if (blocked || missing) permission.push({ action: key, resource: "*", effect: "deny" });
  }
  return permission;
}

function readAgents() {
  const dir = path.join(ROOT, "agents");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((file) => {
      const { data, body } = parseMarkdown(path.join(dir, file));
      const id = data.name ?? path.basename(file, ".md");
      return {
        id,
        system: withSkills(body, data.skills),
        description: data.description,
        mode: id === "coordinator" ? "primary" : "subagent",
        permissions: toPermission(data),
      };
    });
}

function readSkills() {
  const dir = path.join(ROOT, "skills");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((folder) => path.join(dir, folder, "SKILL.md"))
    .filter((file) => fs.existsSync(file))
    .sort()
    .map((file) => {
      const { data, body } = parseMarkdown(file);
      const name = data.name ?? path.basename(path.dirname(file));
      return {
        id: name,
        name,
        description: data.description,
        autoinvoke: !data["disable-model-invocation"],
        path: file,
        content: body,
      };
    });
}

export default Plugin.define({
  id: "hive",
  async setup(ctx) {
    const skills = readSkills();
    const agents = readAgents();
    await ctx.skill.transform((editor) => {
      for (const skill of skills) editor.add(skill);
    });
    await ctx.agent.transform((editor) => {
      for (const { id, ...fields } of agents) {
        editor.update(id, (agent) => Object.assign(agent, fields));
      }
    });
  },
});

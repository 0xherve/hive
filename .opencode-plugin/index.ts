import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Agent } from "@opencode/plugin";
import { Plugin, Skill } from "@opencode/plugin";
import { AbsolutePath } from "@opencode/schema/schema";
import { parse } from "yaml";

type Markdown = { data: Record<string, unknown>; body: string };
type AgentEntry = {
  id: string;
  system: string;
  description: string | undefined;
  mode: Agent.Info["mode"];
  permissions: Agent.Info["permissions"];
};

const HERE: string = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));
const ROOT: string = path.dirname(HERE);

const PERMISSIONS: Record<string, string[]> = {
  read: ["Read"],
  grep: ["Grep"],
  glob: ["Glob"],
  shell: ["Bash"],
  edit: ["Edit", "MultiEdit", "Write"],
  webfetch: ["WebFetch"],
  websearch: ["WebSearch"],
  subagent: ["Agent"],
};

const FRONTMATTER: RegExp = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

function text(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function parseMarkdown(file: string): Markdown {
  const content: string = fs.readFileSync(file, "utf8");
  const match: RegExpMatchArray | null = content.match(FRONTMATTER);
  return {
    data: match ? (parse(match[1]) ?? {}) : {},
    body: content.slice(match?.[0].length ?? 0).trim(),
  };
}

function names(value: unknown): string[] | undefined {
  return typeof value === "string" ? value.split(",").map((name) => name.trim()) : undefined;
}

function withSkills(prompt: string, value: unknown): string {
  const list: string[] = (Array.isArray(value) ? value : [])
    .filter((name) => typeof name === "string")
    .map((name) => name.replace(/^hive:/, ""));
  if (list.length === 0) return prompt;
  const line: string =
    list.length === 1
      ? `Load the ${list[0]} skill before starting.`
      : `Load these skills before starting: ${list.join(", ")}.`;
  return `${prompt}\n\n${line}`;
}

function toPermissions(data: Record<string, unknown>): Agent.Info["permissions"] {
  const allowed: string[] | undefined = names(data.tools);
  const denied: string[] = names(data.disallowedTools) ?? [];
  return Object.entries(PERMISSIONS)
    .filter(([, claude]) => {
      const blocked: boolean = claude.some((name) => denied.includes(name));
      const missing: boolean =
        allowed !== undefined && !claude.some((name) => allowed.includes(name));
      return blocked || missing;
    })
    .map(([action]) => ({ action, resource: "*", effect: "deny" }));
}

function readAgents(): AgentEntry[] {
  const dir: string = path.join(ROOT, "agents");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((file) => {
      const { data, body }: Markdown = parseMarkdown(path.join(dir, file));
      const id: string = text(data.name) ?? path.basename(file, ".md");
      return {
        id,
        system: withSkills(body, data.skills),
        description: text(data.description),
        mode: id === "coordinator" ? "primary" : "subagent",
        permissions: toPermissions(data),
      };
    });
}

function readSkills(): Skill.Info[] {
  const dir: string = path.join(ROOT, "skills");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((folder) => path.join(dir, folder, "SKILL.md"))
    .filter((file) => fs.existsSync(file))
    .sort()
    .map((file) => {
      const { data, body }: Markdown = parseMarkdown(file);
      const name: string = text(data.name) ?? path.basename(path.dirname(file));
      return {
        id: Skill.ID.make(name),
        name: Skill.Name.make(name),
        description: text(data.description),
        autoinvoke: !data["disable-model-invocation"],
        path: AbsolutePath.make(file),
        content: body,
      };
    });
}

export default Plugin.define({
  id: "hive",
  async setup(ctx): Promise<void> {
    const skills: Skill.Info[] = readSkills();
    const agents: AgentEntry[] = readAgents();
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

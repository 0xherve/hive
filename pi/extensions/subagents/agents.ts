import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "@earendil-works/pi-coding-agent";

export type Agent = {
  name: string;
  description: string;
  tools: string[];
  model?: string;
  prompt: string;
};

export const hiveRoot: string = fileURLToPath(new URL("../../..", import.meta.url));

const allTools: string[] = ["read", "grep", "find", "ls", "bash", "edit", "write", "web"];
const piTools: Record<string, string[]> = {
  Read: ["read"],
  Grep: ["grep"],
  Glob: ["find", "ls"],
  Bash: ["bash"],
  Edit: ["edit"],
  MultiEdit: ["edit"],
  Write: ["write"],
  WebFetch: ["web"],
  WebSearch: ["web"],
};

function names(value: unknown): string[] {
  const list: unknown[] =
    typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : [];
  return list.map((item) => String(item).trim()).filter(Boolean);
}

function toPiTools(value: unknown): string[] {
  return names(value).flatMap((name) => piTools[name] ?? []);
}

export function readAgents(dir: string): Agent[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) => {
      const { frontmatter, body } = parseFrontmatter(readFileSync(join(dir, file), "utf8"));
      const denied: string[] = toPiTools(frontmatter.disallowedTools);
      const granted: string[] =
        frontmatter.tools === undefined ? allTools : toPiTools(frontmatter.tools);
      const skills: string[] = names(frontmatter.skills).map((skill) =>
        skill.replace(/^hive:/, ""),
      );
      return {
        name: String(frontmatter.name),
        description: String(frontmatter.description),
        tools: [...new Set(granted)].filter((tool) => !denied.includes(tool)),
        model: typeof frontmatter.model === "string" ? frontmatter.model : undefined,
        prompt: [body, ...skills.map((skill) => `Load the ${skill} skill before starting.`)].join(
          "\n\n",
        ),
      };
    });
}

export function loadAgents(cwd: string, trusted: boolean): Agent[] {
  const found: Agent[] = [
    ...readAgents(join(hiveRoot, "agents")),
    ...(trusted ? readAgents(join(cwd, ".pi", "agents")) : []),
  ];
  const byName: Map<string, Agent> = new Map(
    found.map((agent): [string, Agent] => [agent.name, agent]),
  );
  return [...byName.values()].filter((agent) => agent.name !== "coordinator");
}

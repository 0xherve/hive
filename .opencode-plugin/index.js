import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)))
const ROOT = path.dirname(HERE)
const PKG = JSON.parse(fs.readFileSync(path.join(HERE, "package.json"), "utf8"))

const PERMISSIONS = {
  read: ["Read"],
  grep: ["Grep"],
  glob: ["Glob"],
  list: ["Glob"],
  bash: ["Bash"],
  edit: ["Edit", "MultiEdit", "Write"],
  webfetch: ["WebFetch"],
  websearch: ["WebSearch"],
  task: ["Agent"],
}

function parseMarkdown(file) {
  const text = fs.readFileSync(file, "utf8")
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text)
  if (!match) return { data: {}, body: text.trim() }
  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_-]+)[ \t]*:[ \t]*(.*?)[ \t]*$/.exec(line)
    if (kv && kv[2] !== "") data[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, "$2")
  }
  return { data, body: text.slice(match[0].length).trim() }
}

function names(value) {
  return typeof value === "string" ? value.split(",").map((name) => name.trim()) : undefined
}

function withSkills(prompt, value) {
  const list = (names(value?.replace(/^\[(.*)\]$/, "$1")) ?? []).map((name) => name.replace(/^hive:/, "")).filter(Boolean)
  if (list.length === 0) return prompt
  const line = list.length === 1 ? `Load the ${list[0]} skill before starting.` : `Load these skills before starting: ${list.join(", ")}.`
  return `${prompt}\n\n${line}`
}

function toPermission(data) {
  const allowed = names(data.tools)
  const denied = names(data.disallowedTools) ?? []
  const permission = {}
  for (const [key, claude] of Object.entries(PERMISSIONS)) {
    const blocked = claude.some((name) => denied.includes(name))
    const missing = allowed !== undefined && !claude.some((name) => allowed.includes(name))
    if (blocked || missing) permission[key] = "deny"
  }
  return permission
}

function readAgents() {
  const dir = path.join(ROOT, "agents")
  if (!fs.existsSync(dir)) return {}
  const agents = {}
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".md")).sort()) {
    const { data, body } = parseMarkdown(path.join(dir, file))
    const name = data.name ?? path.basename(file, ".md")
    agents[name] = {
      prompt: withSkills(body, data.skills),
      description: data.description,
      mode: name === "coordinator" ? "primary" : "subagent",
      permission: toPermission(data),
    }
  }
  return agents
}

async function server() {
  return {
    config: async (config) => {
      const skillsDir = path.join(ROOT, "skills")
      config.skills = config.skills ?? {}
      const paths = (config.skills.paths = config.skills.paths ?? [])
      if (!paths.includes(skillsDir)) paths.push(skillsDir)

      config.agent = config.agent ?? {}
      for (const [name, agent] of Object.entries(readAgents())) {
        config.agent[name] = agent
      }
    },
  }
}

export default { id: PKG.name, server }

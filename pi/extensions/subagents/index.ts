import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Api, Model } from "@earendil-works/pi-ai";
import {
  type AgentToolResult,
  type ExtensionAPI,
  type ExtensionContext,
  getAgentDir,
} from "@earendil-works/pi-coding-agent";
import { type Static, Type } from "typebox";
import { Check } from "typebox/value";
import { type Agent, hiveRoot, loadAgents } from "./agents.ts";
import {
  describe,
  getTask,
  isActive,
  listTasks,
  type Phase,
  restoreTasks,
  startTask,
  stopTask,
  summarize,
  type Task,
  TaskSchema,
} from "./tasks.ts";
import { tasksView, widgetLines } from "./view.ts";

const Spawn = Type.Object({
  action: Type.Literal("spawn"),
  agent: Type.String({ description: "Agent name from the available subagents" }),
  title: Type.String({ maxLength: 100, description: "Short task title" }),
  prompt: Type.String({ description: "Self-contained task brief" }),
});
const Parameters = Type.Union([
  Spawn,
  Type.Object({ action: Type.Literal("list") }),
  Type.Object({ action: Type.Literal("inspect"), id: Type.String() }),
  Type.Object({
    action: Type.Literal("stop"),
    id: Type.String(),
    reason: Type.Optional(Type.String()),
  }),
]);
type SpawnParameters = Static<typeof Spawn>;

const entryType: string = "subagent-task";
const webExtension: string = fileURLToPath(new URL("../web.ts", import.meta.url));
const childInstructions: string =
  "You are a focused subagent. Work only on the delegated task and report evidence with file paths. Do not launch other agents or ask the user questions. Distinguish observed facts from recommendations. Return a concise final report; partial or failed work must be labelled.";

function reply(text: string): AgentToolResult<undefined> {
  return { content: [{ type: "text", text }], details: undefined };
}

function resolveModel(ctx: ExtensionContext, agent: Agent): Model<Api> {
  const [provider, ...id] = (agent.model ?? "").split("/");
  const own: Model<Api> | undefined = ctx.modelRegistry.find(provider, id.join("/"));
  if (own && ctx.modelRegistry.hasConfiguredAuth(own)) return own;
  if (!ctx.model) throw new Error("Select a model before spawning a subagent");
  return ctx.model;
}

function spawnTask(
  params: SpawnParameters,
  ctx: ExtensionContext,
  onChange: (task: Task, phase: Phase) => void,
): Task {
  if (process.platform !== "linux")
    throw new Error("Subagents require Linux with a user systemd instance");
  const trusted: boolean = ctx.isProjectTrusted();
  const agents: Agent[] = loadAgents(ctx.cwd, trusted);
  const agent: Agent | undefined = agents.find((candidate) => candidate.name === params.agent);
  if (!agent)
    throw new Error(
      `Unknown agent "${params.agent}". Available: ${agents.map((candidate) => candidate.name).join(", ")}`,
    );
  const model: Model<Api> = resolveModel(ctx, agent);
  const transcript: string = join(getAgentDir(), "subagent-transcripts", `${randomUUID()}.jsonl`);
  return startTask(
    {
      agent: agent.name,
      title: params.title,
      prompt: params.prompt,
      cwd: ctx.cwd,
      transcript,
      piArgs: [
        "--session",
        transcript,
        "--provider",
        model.provider,
        "--model",
        model.id,
        "--no-extensions",
        "--no-skills",
        "--skill",
        join(hiveRoot, "skills"),
        "--no-prompt-templates",
        "--no-themes",
        trusted ? "--approve" : "--no-approve",
        "--tools",
        agent.tools.join(","),
        ...(agent.tools.includes("web") ? ["--extension", webExtension] : []),
        "--append-system-prompt",
        `${agent.prompt}\n\n${childInstructions}`,
      ],
    },
    onChange,
  );
}

export default function subagents(pi: ExtensionAPI): void {
  let context: ExtensionContext | undefined;
  let ticker: NodeJS.Timeout | undefined;

  function refresh(): void {
    if (context?.mode !== "tui") return;
    const running: Task[] = listTasks().filter(isActive);
    context.ui.setWidget("subagents", running.length ? widgetLines(running) : undefined);
    context.ui.setStatus(
      "subagents",
      running.length ? `${running.length} subagents · /tasks` : undefined,
    );
  }

  function onChange(task: Task, phase: Phase): void {
    if (phase !== "activity") pi.appendEntry(entryType, task);
    refresh();
    if (phase !== "settled" || (task.stop && task.stop.by !== "user")) return;
    if (context && context.mode !== "tui") context.ui.notify(summarize(task), "info");
    pi.sendMessage(
      { customType: "subagent-result", content: describe(task), display: true },
      { deliverAs: "followUp", triggerTurn: true },
    );
  }

  pi.on("session_start", (_event, ctx) => {
    context = ctx;
    const saved: Task[] = [];
    for (const entry of ctx.sessionManager.getEntries()) {
      if (
        entry.type === "custom" &&
        entry.customType === entryType &&
        Check(TaskSchema, entry.data)
      )
        saved.push(entry.data);
    }
    restoreTasks(saved);
    ticker = setInterval(() => {
      if (listTasks().some(isActive)) refresh();
    }, 1000);
    refresh();
  });

  pi.on("session_shutdown", async () => {
    clearInterval(ticker);
    await Promise.all(
      listTasks()
        .filter(isActive)
        .map((task) => stopTask(task.id, { by: "shutdown" })),
    );
  });

  pi.on("before_agent_start", (event, ctx) => {
    const available: string = loadAgents(ctx.cwd, ctx.isProjectTrusted())
      .map((agent) => `- ${agent.name}: ${agent.description}`)
      .join("\n");
    return {
      systemPrompt: `${event.systemPrompt}\n\nAvailable subagents:\n${available}\nUse subagents only for independent, self-contained work. Give each child the context it needs and non-overlapping edit scopes. Completion arrives automatically. A user-stopped task must not be restarted or replaced without explicit direction.`,
    };
  });

  pi.registerTool({
    name: "subagents",
    label: "Subagents",
    description: "Manage background Pi subagents. Actions: spawn, list, inspect, stop.",
    promptSnippet: "Delegate independent work to background subagents; inspect or stop them",
    parameters: Parameters,
    async execute(_id, params, _signal, _onUpdate, ctx): Promise<AgentToolResult<undefined>> {
      context = ctx;
      switch (params.action) {
        case "spawn":
          return reply(`Started ${summarize(spawnTask(params, ctx, onChange))}`);
        case "list":
          return reply(listTasks().map(summarize).join("\n") || "No subagents in this session.");
        case "inspect":
          return reply(describe(getTask(params.id)));
        case "stop":
          return reply(
            describe(await stopTask(params.id, { by: "parent-agent", reason: params.reason })),
          );
      }
    },
  });

  pi.registerCommand("tasks", {
    description: "Inspect subagents and stop running ones",
    async handler(_args, ctx): Promise<void> {
      if (ctx.mode !== "tui") {
        ctx.ui.notify(
          listTasks().map(summarize).join("\n") || "No subagents in this session.",
          "info",
        );
        return;
      }
      await ctx.ui.custom<void>((tui, theme, _keybindings, done) => tasksView(tui, theme, done), {
        overlay: true,
      });
    },
  });
}

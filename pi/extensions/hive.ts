import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { hiveRoot, readAgents } from "./subagents/agents.ts";

const on: string = "hive-on";
const off: string = "hive-off";

export default function hive(pi: ExtensionAPI): void {
  let enabled: boolean = false;

  function setEnabled(ctx: ExtensionContext, value: boolean): void {
    enabled = value;
    pi.appendEntry(value ? on : off);
    ctx.ui.setStatus("hive", value ? "Hive mode" : undefined);
  }

  pi.registerFlag("hive", { description: "Start in Hive mode", type: "boolean" });

  pi.registerCommand("hive", {
    description: "Toggle Hive mode: the coordinator prompt for the main session",
    async handler(_args, ctx): Promise<void> {
      setEnabled(ctx, !enabled);
      ctx.ui.notify(`Hive mode ${enabled ? "on" : "off"}`, "info");
    },
  });

  pi.on("session_start", (_event, ctx) => {
    const saved = ctx.sessionManager
      .getEntries()
      .filter(
        (entry) => entry.type === "custom" && (entry.customType === on || entry.customType === off),
      )
      .at(-1);
    enabled = saved?.type === "custom" && saved.customType === on;
    ctx.ui.setStatus("hive", enabled ? "Hive mode" : undefined);
    if (pi.getFlag("hive") === true && !enabled) setEnabled(ctx, true);
  });

  pi.on("before_agent_start", (event) => {
    const coordinator: string | undefined = readAgents(join(hiveRoot, "agents")).find(
      (agent) => agent.name === "coordinator",
    )?.prompt;
    if (!enabled || coordinator === undefined) return undefined;
    return { systemPrompt: `${event.systemPrompt}\n\n${coordinator}` };
  });
}

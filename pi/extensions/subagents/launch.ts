import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { Readable } from "node:stream";
import { StringDecoder } from "node:string_decoder";

export type LaunchSpec = { cwd: string; prompt: string; piArgs: string[] };
export type ChildEvent =
  | { type: "accepted" }
  | { type: "rejected"; error: string }
  | { type: "activity"; text: string }
  | { type: "message"; text: string; error?: string };
export type ChildExit = { code: number | null; stderr: string };
export type Child = { stop: () => Promise<ChildExit>; exited: Promise<ChildExit> };

type RpcMessage = {
  role: string;
  content: { type: string; text?: string }[];
  stopReason?: string;
  errorMessage?: string;
};
type RpcLine = {
  type: string;
  success?: boolean;
  error?: string;
  toolName?: string;
  args?: object;
  assistantMessageEvent?: { type: string };
  message?: RpcMessage;
};

function readLines(stream: Readable, onLine: (line: string) => void): void {
  const decoder: StringDecoder = new StringDecoder("utf8");
  let pending: string = "";
  stream.on("data", (chunk) => {
    pending += decoder.write(chunk);
    let end: number = pending.indexOf("\n");
    while (end !== -1) {
      onLine(pending.slice(0, end));
      pending = pending.slice(end + 1);
      end = pending.indexOf("\n");
    }
  });
}

function toEvent(line: RpcLine): ChildEvent | undefined {
  if (line.type === "response")
    return line.success
      ? { type: "accepted" }
      : { type: "rejected", error: line.error ?? "Pi rejected the task" };
  if (line.type === "tool_execution_start")
    return {
      type: "activity",
      text: `${line.toolName} ${JSON.stringify(line.args)}`.slice(0, 120),
    };
  if (line.type === "message_update")
    return {
      type: "activity",
      text: line.assistantMessageEvent?.type === "thinking_delta" ? "Thinking" : "Writing response",
    };
  if (line.type === "message_end" && line.message?.role === "assistant") {
    const { content, stopReason, errorMessage } = line.message;
    const failed: boolean = stopReason === "error" || stopReason === "aborted";
    return {
      type: "message",
      text: content
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("\n"),
      error: failed ? (errorMessage ?? `Pi response ${stopReason}`) : undefined,
    };
  }
  return undefined;
}

export function launch(spec: LaunchSpec, onEvent: (event: ChildEvent) => void): Child {
  const envKeys: string[] = Object.keys(process.env).filter((key) =>
    /^[A-Za-z_][A-Za-z0-9_]*$/.test(key),
  );
  const child: ChildProcessWithoutNullStreams = spawn("systemd-run", [
    "--user",
    "--pipe",
    "--collect",
    "--quiet",
    "--service-type=exec",
    `--unit=pi-subagent-${randomUUID()}`,
    "--property=TimeoutStopSec=3s",
    `--working-directory=${spec.cwd}`,
    ...envKeys.map((key) => `--setenv=${key}`),
    "--",
    "pi",
    "--mode",
    "rpc",
    ...spec.piArgs,
  ]);
  let stderr: string = "";

  function send(command: object): void {
    if (child.stdin.writable) child.stdin.write(`${JSON.stringify(command)}\n`);
  }

  readLines(child.stdout, (text) => {
    let line: RpcLine;
    try {
      line = JSON.parse(text);
    } catch {
      stderr += `Unreadable Pi output: ${text.slice(0, 200)}\n`;
      return;
    }
    const event: ChildEvent | undefined = toEvent(line);
    if (event) onEvent(event);
    if (event?.type === "rejected" || line.type === "agent_settled") child.stdin.end();
  });
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk).slice(-2000);
  });
  child.stdin.on("error", (error) => {
    stderr += `${error.message}\n`;
  });
  child.on("error", (error) => {
    stderr += `${error.message}\n`;
  });

  const exited: Promise<ChildExit> = new Promise((resolve) =>
    child.on("close", (code) => resolve({ code, stderr })),
  );
  send({ type: "prompt", message: spec.prompt });

  return {
    exited,
    async stop(): Promise<ChildExit> {
      send({ type: "abort" });
      child.stdin.end();
      return exited;
    },
  };
}

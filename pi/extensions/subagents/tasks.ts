import { randomUUID } from "node:crypto";
import {
  DEFAULT_MAX_BYTES,
  DEFAULT_MAX_LINES,
  formatSize,
  type TruncationResult,
  truncateHead,
} from "@earendil-works/pi-coding-agent";
import { type Static, Type } from "typebox";
import { type Child, type ChildEvent, type ChildExit, type LaunchSpec, launch } from "./launch.ts";

export const TaskSchema = Type.Object({
  id: Type.String(),
  agent: Type.String(),
  title: Type.String(),
  transcript: Type.String(),
  status: Type.Enum([
    "starting",
    "running",
    "cancelling",
    "completed",
    "failed",
    "cancelled",
    "interrupted",
  ]),
  startedAt: Type.Number(),
  endedAt: Type.Optional(Type.Number()),
  activity: Type.String(),
  output: Type.String(),
  error: Type.Optional(Type.String()),
  stop: Type.Optional(
    Type.Object({
      by: Type.Enum(["user", "parent-agent", "shutdown"]),
      reason: Type.Optional(Type.String()),
    }),
  ),
});
export type Task = Static<typeof TaskSchema>;
export type Stop = NonNullable<Task["stop"]>;
export type Phase = "started" | "activity" | "settled";
export type TaskSpec = LaunchSpec & { agent: string; title: string; transcript: string };

const maxConcurrent: number = 4;
const stoppers: Record<Stop["by"], string> = {
  user: "the user",
  "parent-agent": "the parent agent",
  shutdown: "session shutdown",
};
const tasks: Map<string, Task> = new Map();
const children: Map<string, Child> = new Map();

export function isActive(task: Task): boolean {
  return task.status === "starting" || task.status === "running" || task.status === "cancelling";
}

export function listTasks(): Task[] {
  return [...tasks.values()];
}

export function getTask(id: string): Task {
  const task: Task | undefined = tasks.get(id);
  if (!task) throw new Error(`Unknown subagent: ${id}`);
  return task;
}

export function restoreTasks(saved: Task[]): void {
  tasks.clear();
  for (const task of saved)
    tasks.set(
      task.id,
      isActive(task)
        ? { ...task, status: "interrupted", endedAt: Date.now(), activity: "Parent session ended" }
        : task,
    );
}

export function elapsed(task: Task): string {
  return `${Math.floor(((task.endedAt ?? Date.now()) - task.startedAt) / 1000)}s`;
}

export function summarize(task: Task): string {
  return `${task.id} ${task.status} ${task.agent} "${task.title}" ${elapsed(task)}`;
}

function bound(text: string, transcript: string): string {
  const cut: TruncationResult = truncateHead(text, {
    maxLines: DEFAULT_MAX_LINES,
    maxBytes: DEFAULT_MAX_BYTES,
  });
  if (!cut.truncated) return text;
  return `${cut.content}\n\n[Output truncated: ${cut.outputLines} of ${cut.totalLines} lines (${formatSize(cut.outputBytes)} of ${formatSize(cut.totalBytes)}). Full output in the transcript: ${transcript}]`;
}

export function describe(task: Task): string {
  return [
    `Subagent ${summarize(task)}`,
    task.stop &&
      `Stopped by ${stoppers[task.stop.by]}${task.stop.reason ? `: ${task.stop.reason}` : ""}. Do not restart or replace this task without explicit direction.`,
    task.error && `Error: ${task.error}`,
    task.status !== "completed" &&
      `Task did not complete. Any output below is partial. Last activity: ${task.activity}`,
    task.output,
    `Transcript: ${task.transcript}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function settle(task: Task, exit: ChildExit): void {
  task.endedAt = Date.now();
  task.error ??=
    exit.code === 0 ? undefined : exit.stderr.trim() || `Pi exited with code ${exit.code}`;
  if (task.stop) task.status = "cancelled";
  else if (task.error) task.status = "failed";
  else if (!task.output.trim()) {
    task.status = "failed";
    task.error = "Pi ended without a final report";
  } else task.status = "completed";
  task.activity = task.error ?? task.status;
}

export function startTask(spec: TaskSpec, onChange: (task: Task, phase: Phase) => void): Task {
  if (listTasks().filter(isActive).length >= maxConcurrent) {
    throw new Error(
      `Subagent concurrency limit reached (${maxConcurrent}). Results arrive automatically; do not poll or retry until a child finishes.`,
    );
  }
  const task: Task = {
    id: `sa-${randomUUID().slice(0, 8)}`,
    agent: spec.agent,
    title: spec.title,
    transcript: spec.transcript,
    status: "starting",
    startedAt: Date.now(),
    activity: "Starting Pi",
    output: "",
  };

  function handle(event: ChildEvent): void {
    if (event.type === "activity" && event.text === task.activity) return;
    if (event.type === "accepted" && task.status === "starting") task.status = "running";
    if (event.type === "rejected") task.error = event.error;
    if (event.type === "message") {
      task.output = bound(event.text, task.transcript);
      task.error = event.error;
    }
    if (event.type === "activity") task.activity = event.text;
    onChange(task, "activity");
  }

  const child: Child = launch(spec, handle);
  tasks.set(task.id, task);
  children.set(task.id, child);
  child.exited.then((exit) => {
    children.delete(task.id);
    settle(task, exit);
    onChange(task, "settled");
  });
  onChange(task, "started");
  return task;
}

export async function stopTask(id: string, stop: Stop): Promise<Task> {
  const task: Task = getTask(id);
  const child: Child | undefined = children.get(id);
  if (!child) return task;
  if (!task.stop) {
    task.stop = stop;
    task.status = "cancelling";
    task.activity = "Stopping agent and tool processes";
  }
  await child.stop();
  return task;
}

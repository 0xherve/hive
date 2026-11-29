import type { Theme } from "@earendil-works/pi-coding-agent";
import {
  type Component,
  matchesKey,
  stripTerminalSequences,
  type TUI,
  truncateToWidth,
} from "@earendil-works/pi-tui";
import { elapsed, isActive, listTasks, stopTask, summarize, type Task } from "./tasks.ts";

function clean(text: string): string {
  return stripTerminalSequences(text).replace(/\p{Cc}/gu, " ");
}

export function widgetLines(running: Task[]): string[] {
  return running.map((task) =>
    clean(`${task.agent} · ${task.title}  ${task.status} ${elapsed(task)}  ${task.activity}`),
  );
}

export function tasksView(tui: TUI, theme: Theme, done: () => void): Component {
  let selected: number = 0;
  const timer: NodeJS.Timeout = setInterval(() => tui.requestRender(), 500);

  function ordered(): Task[] {
    const all: Task[] = listTasks();
    return [...all.filter(isActive), ...all.filter((task) => !isActive(task)).reverse()];
  }

  return {
    render(width: number): string[] {
      const rows: string[] = ordered().flatMap((task, index) => [
        theme.fg(
          index === selected ? "accent" : "text",
          `${index === selected ? "›" : " "} ${clean(summarize(task))}`,
        ),
        theme.fg("dim", `    ${clean(task.activity)}`),
      ]);
      const lines: string[] = [
        theme.fg("accent", "Subagents"),
        ...(rows.length ? rows : ["No subagents in this session."]),
        theme.fg("muted", "↑↓ select · x stop · Esc close"),
      ];
      return lines.map((line) => truncateToWidth(line, width, "…", true));
    },
    handleInput(data: string): void {
      const tasks: Task[] = ordered();
      if (matchesKey(data, "escape")) {
        clearInterval(timer);
        done();
      } else if (matchesKey(data, "up")) selected = Math.max(0, selected - 1);
      else if (matchesKey(data, "down")) selected = Math.min(tasks.length - 1, selected + 1);
      else if (data === "x" && tasks[selected] && isActive(tasks[selected]))
        void stopTask(tasks[selected].id, { by: "user" });
      tui.requestRender();
    },
    // biome-ignore lint/suspicious/noEmptyBlockStatements: Component requires invalidate; nothing is cached
    invalidate(): void {},
  };
}

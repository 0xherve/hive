import {
  type AgentToolResult,
  DEFAULT_MAX_BYTES,
  DEFAULT_MAX_LINES,
  type ExtensionAPI,
  formatSize,
  type TruncationResult,
  truncateHead,
} from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const Parameters = Type.Object({
  action: Type.Union([Type.Literal("search"), Type.Literal("read")], {
    description: "search: web SERP. read: fetch a URL as markdown.",
  }),
  q: Type.String({ description: "Search query, or URL when action is read" }),
});

const timeoutMs: number = 30_000;

function reply(text: string): AgentToolResult<undefined> {
  return { content: [{ type: "text", text }], details: undefined };
}

async function fetchText(
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal | undefined,
): Promise<AgentToolResult<undefined>> {
  const timeout: AbortSignal = AbortSignal.timeout(timeoutMs);
  const response: Response = await fetch(url, {
    headers,
    signal: AbortSignal.any(signal ? [signal, timeout] : [timeout]),
  });
  const body: string = await response.text();
  if (!response.ok)
    throw new Error(`${response.status} ${response.statusText}\n${body.slice(0, 300)}`);
  const cut: TruncationResult = truncateHead(body, {
    maxLines: DEFAULT_MAX_LINES,
    maxBytes: DEFAULT_MAX_BYTES,
  });
  if (!cut.truncated) return reply(body);
  return reply(
    `${cut.content}\n\n[Truncated: ${cut.outputLines} of ${cut.totalLines} lines (${formatSize(cut.outputBytes)} of ${formatSize(cut.totalBytes)})]`,
  );
}

export default function web(pi: ExtensionAPI): void {
  pi.registerTool({
    name: "web",
    label: "Web",
    description:
      "Search the web or read a page. action=search with a search query (needs JINA_API_KEY), or action=read with a URL. Output is truncated to 2000 lines or 50KB.",
    promptSnippet: "Search the web or read a URL",
    promptGuidelines: [
      "Use web with action=search for current information, facts, or recent events.",
      "Use web with action=read when you already have a URL and need the page contents.",
    ],
    parameters: Parameters,
    async execute(_toolCallId, params, signal): Promise<AgentToolResult<undefined>> {
      const q: string = params.q.trim();
      if (params.action === "search") {
        const key: string | undefined = process.env.JINA_API_KEY?.trim();
        if (!key)
          throw new Error(
            "Web search needs the JINA_API_KEY environment variable (free key at https://jina.ai)",
          );
        return fetchText(
          `https://s.jina.ai/${encodeURIComponent(q)}`,
          { Authorization: `Bearer ${key}`, "X-Respond-With": "no-content" },
          signal,
        );
      }
      const url: URL = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(q) ? q : `https://${q}`);
      if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password) {
        throw new Error("URL must use HTTP or HTTPS and must not include credentials");
      }
      url.hash = "";
      return fetchText(`https://r.jina.ai/${url.href}`, { "X-Engine": "browser" }, signal);
    },
  });
}

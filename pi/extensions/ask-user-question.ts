import type {
  AgentToolResult,
  ExtensionAPI,
  ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { type Static, Type } from "typebox";

const Question = Type.Object({
  question: Type.String({ description: "The full question, ending with a question mark" }),
  header: Type.String({ maxLength: 12, description: "Very short label for the question" }),
  options: Type.Array(
    Type.Object({
      label: Type.String({
        description:
          "Short choice text. Put the recommended option first and end its label with (Recommended)",
      }),
      description: Type.String({ description: "What picking this option means or implies" }),
    }),
    { minItems: 2, maxItems: 4 },
  ),
  multiSelect: Type.Optional(Type.Boolean({ description: "Allow several options to be picked" })),
});
const Parameters = Type.Object({ questions: Type.Array(Question, { minItems: 1, maxItems: 4 }) });
type Ask = Static<typeof Question>;

const other: string = "Other (type your own answer)";
const done: string = "Done";

function reply(text: string): AgentToolResult<undefined> {
  return { content: [{ type: "text", text }], details: undefined };
}

async function ask(ctx: ExtensionContext, q: Ask): Promise<string | undefined> {
  const title: string = `${q.header}: ${q.question}`;
  const picked: string[] = [];
  while (true) {
    const rows: string[] = q.options.map(
      (o) =>
        `${q.multiSelect ? (picked.includes(o.label) ? "[x] " : "[ ] ") : ""}${o.label} - ${o.description}`,
    );
    const choice: string | undefined = await ctx.ui.select(
      title,
      q.multiSelect ? [...rows, other, done] : [...rows, other],
    );
    if (choice === undefined) return undefined;
    if (choice === done) return picked.join(", ");
    if (choice === other) {
      const text: string | undefined = await ctx.ui.input(title);
      if (!q.multiSelect) return text;
      if (text) picked.push(text);
      continue;
    }
    const label: string = q.options[rows.indexOf(choice)].label;
    if (!q.multiSelect) return label;
    const at: number = picked.indexOf(label);
    if (at < 0) picked.push(label);
    else picked.splice(at, 1);
  }
}

export default function askUserQuestion(pi: ExtensionAPI): void {
  pi.registerTool({
    name: "AskUserQuestion",
    label: "Ask User Question",
    description:
      "Ask the user 1-4 multiple-choice questions to clarify requirements, get a preference or confirm a decision. The user can always type their own answer instead of picking an option.",
    promptSnippet: "Ask the user multiple-choice questions and read their answers",
    promptGuidelines: [
      "Use AskUserQuestion when a decision is the user's to make. Put the recommended option first and end its label with (Recommended).",
    ],
    parameters: Parameters,
    async execute(_id, params, _signal, _onUpdate, ctx): Promise<AgentToolResult<undefined>> {
      if (!ctx.hasUI) return reply("Error: no UI available to ask the user");
      const lines: string[] = [];
      for (const q of params.questions) {
        const answer: string | undefined = await ask(ctx, q);
        if (answer === undefined) return reply("The user declined to answer the questions");
        lines.push(`"${q.question}" = "${answer}"`);
      }
      return reply(`The user answered:\n${lines.join("\n")}`);
    },
  });
}

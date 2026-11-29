---
name: interview
description: Collect the user's decisions through the question tool until you reach a common understanding. Use when work is blocked on choices only they can make.
---

Interview the user until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round, then wait for the user's answers before the next round.

Ask every question through the question tool. One question per decision, 2-4 options, your recommended option first and marked "(Recommended)", the tradeoff in each option's description. The tool takes up to 4 questions per call; split a larger frontier across calls. If there is no question tool, give one recap with your recommended answer for each decision, so a single "go on" accepts them all.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, not the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.) find it; don't ask the user for anything you could look up yourself. Don't block on it: a running exploration is an unsettled prerequisite, so only the questions downstream of it wait for the fact; ask the rest of the frontier now. The _decisions_ are the user's: put each to them and wait.

Small or reversible choices take your recommended default instead of a question. Note each one as an assumption.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed. Close with a **Summary**, in your own words:

- **Goal**: what the user is trying to achieve and why.
- **Current understanding**: what is being built or done, as you now see it, and what matters most to the user in it.
- **Decisions**: each choice the user made.
- **Assumptions**: each default you took.

Write the goal and understanding as your read of the user, not a list of their answers. If they correct anything, revise the summary and show it again. Do not act on it until the user confirms you have reached a shared understanding.

// The honest half, and the reason this repo exists.
//
//   npm run cliff
//   DEMO_REPLAY=1 npm run cliff        (no network touched)
//
// Two tasks, same domain, same output format, similar length. The only thing
// that changes is the number of dependent reasoning steps. Three tiers, so you
// can see WHERE the line falls, which is not where the usual pitch puts it.

import { TASKS } from "../tasks/tasks.ts";
import { TIERS, type Tier } from "./config.ts";
import { run } from "./llm.ts";
import { heading, line, output, verdict } from "./report.ts";

const ORDER: Tier[] = ["local", "cheap", "frontier"];

const grid: Record<string, Record<Tier, boolean>> = {};

for (const task of TASKS) {
  heading(task.title);
  console.log(task.note + "\n");

  for (const tier of ORDER) {
    const r = await run(task.id, tier, task.prompt, task.system);
    const c = task.check(r.text);
    verdict(TIERS[tier].label, c.pass, c.why);
    (grid[task.id] ??= {} as Record<Tier, boolean>)[tier] = c.pass;
    if (!c.pass && task.id === "rules" && tier !== "frontier") output(r, 420);
  }
}

heading("Where the line actually falls");
const pad = (s: string) => s.padEnd(17);
console.log(pad("") + ORDER.map((t) => pad(TIERS[t].label)).join(""));
for (const task of TASKS) {
  console.log(pad(task.id) + ORDER.map((t) => pad(grid[task.id][t] ? "owns it" : "falls over")).join(""));
}

console.log(`\n${line("·")}`);

const cheapFails = grid.rules?.cheap === false;
const frontierPasses = grid.rules?.frontier === true;

if (cheapFails && frontierPasses) {
  console.log(
    `The cheap hosted model fails the same task the laptop fails, and it fails it the\n` +
      `same way: takes the first matching rule and stops. So the line is not between\n` +
      `your machine and the cloud. It is between model capability and how many\n` +
      `dependent steps the task needs.\n\n` +
      `That reframes the decision. If a task is simple enough that a cheap hosted model\n` +
      `handles it, a local model handles it too, and you are paying per request and\n` +
      `exporting your data for nothing. If a task is deep enough to need the frontier\n` +
      `model, running it locally on 3B was never going to work regardless of budget.\n\n` +
      `Decide capability first. Decide where it runs second, on cost and privacy.`,
  );
} else {
  console.log(
    `The three tiers did not split the way they did on 2026-07-31. Models move. Widen\n` +
      `the gap between the two tasks until something fails, because a suite where\n` +
      `everything passes tells you nothing about where your edge is.`,
  );
}

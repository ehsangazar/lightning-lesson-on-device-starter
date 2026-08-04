// The honest half, and the reason this repo exists.
//
//   npm run cliff
//   DEMO_REPLAY=1 npm run cliff        (no network touched)
//
// Two jobs, same subject, same answer format, similar length. The only thing
// that changes is how many steps of thinking each one needs. Three models, so
// you can see WHERE the line falls, which is not where people usually put it.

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

heading("Where the line really is");
const pad = (s: string) => s.padEnd(22);
console.log(pad("") + ORDER.map((t) => pad(TIERS[t].label)).join(""));
for (const task of TASKS) {
  console.log(pad(task.short) + ORDER.map((t) => pad(grid[task.id][t] ? "handles it" : "breaks")).join(""));
}

console.log(`\n${line("·")}`);

const cheapFails = grid.rules?.cheap === false;
const frontierPasses = grid.rules?.frontier === true;

if (cheapFails && frontierPasses) {
  console.log(
    `The cheap cloud model breaks on the same job the laptop breaks on, and it breaks\n` +
      `it the same way: takes the first rule that matches and stops. So the split is not\n` +
      `your machine versus the cloud. It is how smart the model is, against how many\n` +
      `steps of thinking the job needs.\n\n` +
      `That changes the decision. If a job is simple enough for a cheap cloud model, a\n` +
      `model on your laptop can do it too, and you are paying for every call and sending\n` +
      `your data out for nothing. If a job is hard enough to need the top model, a small\n` +
      `model on your laptop was never going to work, whatever your budget.\n\n` +
      `Choose how smart first. Choose where it runs second, on cost and privacy.`,
  );
} else {
  console.log(
    `The three models did not split the way they did on 2026-07-31. Models change.\n` +
      `Make the second job harder until something breaks, because a set of tests where\n` +
      `everything passes tells you nothing about where your limit is.`,
  );
}

// Demo two: the honest half. Same model, same domain, one step harder, and it
// falls over while the frontier model does not.
//
//   npm run cliff
//   DEMO_REPLAY=1 npm run cliff
//
// Run this immediately after bench. Alone it reads as "small models are bad";
// straight after bench it reads as "small models have an edge, and here it is".

import { TASKS } from "../tasks/tasks.ts";
import { run } from "./llm.ts";
import { heading, line, output, verdict } from "./report.ts";

heading("Where does this model stop being reliable?");

const results: { title: string; localPass: boolean; frontierPass: boolean }[] = [];

for (const task of TASKS) {
  console.log(`\n${task.title}`);
  console.log(line("·"));
  console.log(task.note);

  const local = await run(task.id, "local", task.prompt, task.system);
  const frontier = await run(task.id, "frontier", task.prompt, task.system);

  const l = task.check(local.text);
  const f = task.check(frontier.text);

  process.stdout.write("\nlocal     ");
  verdict(l.pass, l.why);
  process.stdout.write("frontier  ");
  verdict(f.pass, f.why);

  if (!l.pass && f.pass) output(local);

  results.push({ title: task.title, localPass: l.pass, frontierPass: f.pass });
}

heading("The edge");
for (const r of results) {
  console.log(`${r.localPass ? "  owns it   " : "  falls over"}  ${r.title}`);
}

const cliff = results.find((r) => !r.localPass && r.frontierPass);
console.log(
  cliff
    ? `\nThe cliff is between those two tasks, and it is steep rather than gradual.\n` +
        `Note what it is NOT about: both tasks are the same domain, similar length,\n` +
        `same output format. What changed is the number of dependent steps.\n` +
        `That is the axis to test your own tasks along.`
    : `\nNo cliff on these two today. Either the model got better, or these tasks are\n` +
        `too close together. Make the second one harder until it breaks: that is the\n` +
        `whole exercise, and a suite where nothing fails tells you nothing.`,
);

// Demo one: the same scoped task, both sides, side by side.
//
//   npm run bench
//   DEMO_REPLAY=1 npm run bench     (no network, uses recordings/)

import { byId } from "../tasks/tasks.ts";
import { run } from "./llm.ts";
import { compare, heading, output, verdict } from "./report.ts";

const task = byId(process.argv[2] ?? "extract");

heading(task.title);
console.log(task.note);

const local = await run(task.id, "local", task.prompt, task.system);
const frontier = await run(task.id, "frontier", task.prompt, task.system);

heading("Numbers");
compare(local, frontier);

heading("Did each one actually get it right?");
const l = task.check(local.text);
const f = task.check(frontier.text);
process.stdout.write("local     ");
verdict(l.pass, l.why);
process.stdout.write("frontier  ");
verdict(f.pass, f.why);

if (l.pass && f.pass) {
  const faster = frontier.msTotal / local.msTotal;
  heading("So");
  console.log(
    `Same answer from both. Local was ${faster.toFixed(1)}x faster end to end and cost nothing,\n` +
      `and the ticket never left the machine. On this task the frontier call is\n` +
      `paying for capability the task does not use.`,
  );
}

output(local);

// Demo one: the same small job on all three models, side by side.
//
//   npm run bench
//   npm run bench rules
//   DEMO_REPLAY=1 npm run bench

import { byId } from "../tasks/tasks.ts";
import { TIERS, type Tier } from "./config.ts";
import { run } from "./llm.ts";
import { compare, heading, output, verdict } from "./report.ts";

const ORDER: Tier[] = ["local", "cheap", "frontier"];
const task = byId(process.argv[2] ?? "extract");

heading(task.title);
console.log(task.note);

const results = [];
for (const tier of ORDER) results.push(await run(task.id, tier, task.prompt, task.system));

heading("Numbers");
compare(results);

heading("Did each one actually get it right?");
for (const r of results) {
  const c = task.check(r.text);
  verdict(TIERS[r.tier].label, c.pass, c.why);
}

const [local, cheap] = results;
if (task.check(local.text).pass && task.check(cheap.text).pass) {
  heading("So");
  const slower = local.msTotal / cheap.msTotal;
  console.log(
    `Same answer from all three. The cost went from ${(cheap.cost * 1e6).toFixed(0)} dollars per million calls to\n` +
      `nothing, and the email never left your machine.\n\n` +
      (slower > 1.2
        ? `But it was SLOWER, not faster: the laptop took ${slower.toFixed(1)}x longer. On a laptop that is\n` +
          `the normal result, and "local is faster" is the claim to stop repeating. Their\n` +
          `computers beat your laptop by more than the trip over the internet costs you.\n` +
          `Local is faster when the internet is slow, missing, or you are sending a lot of\n` +
          `data. Not the rest of the time.`
        : `The laptop was also ${(1 / slower).toFixed(1)}x faster here. That is true of this machine and this\n` +
          `job, not a rule. Measure it on yours.`),
  );
}

output(local);

// Demo one: the same scoped task across all three tiers, side by side.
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
    `Same answer from all three. Cost went from ${(cheap.cost * 1e6).toFixed(0)} dollars per million calls to nothing,\n` +
      `and the ticket never left the machine.\n\n` +
      (slower > 1.2
        ? `Latency went the WRONG way: local took ${slower.toFixed(1)}x longer. On a laptop that is\n` +
          `the normal result, and it is the claim to stop repeating. Their hardware beats\n` +
          `your hardware by more than the round trip costs you. Local wins on latency when\n` +
          `the network is bad, absent, or the payload is large, and not reliably otherwise.`
        : `Local was also ${(1 / slower).toFixed(1)}x faster here, which is a property of this machine\n` +
          `and this payload rather than a law. Measure it on yours.`),
  );
}

output(local);

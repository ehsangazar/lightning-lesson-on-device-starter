// Run this while the network works, so the talk survives when it does not.
//
//   OPENROUTER_API_KEY=... npm run record
//
// Then DEMO_REPLAY=1 makes every other script read from recordings/ and touch
// nothing. Re-record whenever a prompt or a model tag changes, or replay will
// happily show the audience an answer to a question you are no longer asking.

import { TASKS } from "../tasks/tasks.ts";
import { REPLAY, type Tier } from "./config.ts";
import { run } from "./llm.ts";
import { writeRecording } from "./recordings.ts";

if (REPLAY) throw new Error("DEMO_REPLAY=1 is set. Unset it, or you will record the recordings.");

const ORDER: Tier[] = ["local", "cheap", "frontier"];

for (const task of TASKS) {
  for (const tier of ORDER) {
    process.stdout.write(`recording ${task.id}.${tier} … `);
    const result = await run(task.id, tier, task.prompt, task.system);
    await writeRecording(task.id, result);
    console.log(`${result.msTotal.toFixed(0)}ms, ${task.check(result.text).pass ? "PASS" : "FAIL"}`);
  }
}

console.log("\nDone. Verify with: DEMO_REPLAY=1 npm run cliff");

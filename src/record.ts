// Run this while the network works, so the talk survives when it does not.
//
//   OPENAI_API_KEY=... npm run record
//
// Then DEMO_REPLAY=1 makes every other script read from recordings/ and touch
// nothing. Re-record whenever a prompt or a model tag changes, or replay will
// happily show the audience an answer to a question you are no longer asking.

import { TASKS } from "../tasks/tasks.ts";
import { run } from "./llm.ts";
import { writeRecording } from "./recordings.ts";
import { REPLAY } from "./config.ts";

if (REPLAY) {
  throw new Error("DEMO_REPLAY=1 is set. Unset it, or you will record the recordings.");
}

for (const task of TASKS) {
  for (const where of ["local", "frontier"] as const) {
    process.stdout.write(`recording ${task.id}.${where} … `);
    const result = await run(task.id, where, task.prompt, task.system);
    await writeRecording(task.id, result);
    const { pass } = task.check(result.text);
    console.log(`${result.msTotal.toFixed(0)}ms, ${pass ? "PASS" : "FAIL"}`);
  }
}

console.log("\nDone. Verify with: DEMO_REPLAY=1 npm run cliff");

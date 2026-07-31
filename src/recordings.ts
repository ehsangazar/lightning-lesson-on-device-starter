// The recorded fallback. A demo that depends on venue wifi is a demo you have
// decided to gamble with.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Tier } from "./config.ts";
import type { Result } from "./llm.ts";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "recordings");
const pathFor = (id: string, tier: Tier) => join(DIR, `${id}.${tier}.json`);

export async function readRecording(id: string, tier: Tier): Promise<Result> {
  const file = pathFor(id, tier);
  try {
    return JSON.parse(await readFile(file, "utf8")) as Result;
  } catch (cause) {
    throw new Error(`No recording at ${file}. Run "npm run record" with a working network first.`, { cause });
  }
}

export async function writeRecording(id: string, result: Result): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(pathFor(id, result.tier), JSON.stringify(result, null, 2) + "\n");
}

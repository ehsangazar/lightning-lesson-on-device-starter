// What gets printed. Big enough to read from the back of a room, narrow enough
// to fit on a shared screen.

import { TIERS } from "./config.ts";
import type { Result } from "./llm.ts";

const money = (n: number) => (n === 0 ? "$0" : `$${n.toFixed(6)}`);
const bulk = (n: number) => (n === 0 ? "$0" : `$${(n * 1e6).toFixed(0)}`);

export const line = (char = "─", width = 88) => char.repeat(width);

export function heading(text: string): void {
  console.log(`\n${text}\n${line()}`);
}

/** Three columns, because comparing all three at once IS the point. */
export function compare(results: Result[]): void {
  const cols = ["", ...results.map((r) => TIERS[r.tier].label)];
  const rows: string[][] = [
    cols,
    ["model", ...results.map((r) => r.model)],
    ["time per answer", ...results.map((r) => `${(r.msTotal / 1000).toFixed(1)} sec`)],
    ["words per second", ...results.map((r) => r.tokensPerSecond.toFixed(1))],
    ["cost of this call", ...results.map((r) => money(r.cost))],
    ["cost of 1M calls", ...results.map((r) => bulk(r.cost))],
    ["data leaves your machine", ...results.map((r) => (r.tier === "local" ? "no" : "yes"))],
  ];

  const w = [26, ...results.map(() => 22)];
  for (const row of rows) console.log(row.map((c, i) => c.padEnd(w[i])).join(""));
  if (results.some((r) => r.replayed)) console.log("\n(these are saved answers from recordings/, nothing was called)");
}

export function verdict(label: string, pass: boolean, why: string): void {
  console.log(`${label.padEnd(20)}${pass ? "PASS" : "FAIL"}  ${why}`);
}

export function output(r: Result, limit = 700): void {
  console.log(`\n--- ${TIERS[r.tier].label} said ---`);
  console.log(r.text.length > limit ? r.text.slice(0, limit) + "\n[…truncated]" : r.text);
}

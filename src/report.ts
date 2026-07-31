// Terminal output. Wide enough to read from the back of a room, narrow enough
// to fit a shared screen at 100 columns.

import { TIERS } from "./config.ts";
import type { Result } from "./llm.ts";

const money = (n: number) => (n === 0 ? "$0" : `$${n.toFixed(6)}`);
const bulk = (n: number) => (n === 0 ? "$0" : `$${(n * 1e6).toFixed(0)}`);

export const line = (char = "─", width = 88) => char.repeat(width);

export function heading(text: string): void {
  console.log(`\n${text}\n${line()}`);
}

/** Three columns, because the three-way comparison is the argument. */
export function compare(results: Result[]): void {
  const cols = ["", ...results.map((r) => TIERS[r.tier].label)];
  const rows: string[][] = [
    cols,
    ["model", ...results.map((r) => r.model)],
    ["latency", ...results.map((r) => `${r.msTotal.toFixed(0)}ms`)],
    ["tokens/sec", ...results.map((r) => r.tokensPerSecond.toFixed(1))],
    ["cost, this call", ...results.map((r) => money(r.cost))],
    ["cost, 1M calls", ...results.map((r) => bulk(r.cost))],
    ["data leaves box", ...results.map((r) => (r.tier === "local" ? "no" : "yes"))],
  ];

  const w = [17, ...results.map(() => 24)];
  for (const row of rows) console.log(row.map((c, i) => c.padEnd(w[i])).join(""));
  if (results.some((r) => r.replayed)) console.log("\n(replayed from recordings/, not a live call)");
}

export function verdict(label: string, pass: boolean, why: string): void {
  console.log(`${label.padEnd(17)}${pass ? "PASS" : "FAIL"}  ${why}`);
}

export function output(r: Result, limit = 700): void {
  console.log(`\n--- ${TIERS[r.tier].label} said ---`);
  console.log(r.text.length > limit ? r.text.slice(0, limit) + "\n[…truncated]" : r.text);
}

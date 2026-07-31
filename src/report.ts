// Terminal output. Wide enough to read from the back of a room, narrow enough
// to fit a shared screen at 80 columns.

import type { Result } from "./llm.ts";

const money = (n: number) => (n === 0 ? "$0" : `$${n.toFixed(6)}`);
const ms = (n: number) => `${n.toFixed(0)}ms`;

export function line(char = "─", width = 74): string {
  return char.repeat(width);
}

export function heading(text: string): void {
  console.log(`\n${text}\n${line()}`);
}

/** Side by side, because the comparison is the argument. */
export function compare(a: Result, b: Result): void {
  const rows: [string, string, string][] = [
    ["", a.where.toUpperCase(), b.where.toUpperCase()],
    ["model", a.model, b.model],
    ["latency", ms(a.msTotal), ms(b.msTotal)],
    ["tokens/sec", a.tokensPerSecond.toFixed(1), b.tokensPerSecond.toFixed(1)],
    ["output tokens", String(a.outputTokens), String(b.outputTokens)],
    ["cost, this call", money(a.cost), money(b.cost)],
    ["cost, 1M calls", money(a.cost * 1e6).replace(/(\.\d{2})\d+/, "$1"), money(b.cost * 1e6).replace(/(\.\d{2})\d+/, "$1")],
  ];

  const w = [16, 26, 26];
  for (const row of rows) {
    console.log(row.map((cell, i) => cell.padEnd(w[i])).join(""));
  }
  if (a.replayed || b.replayed) console.log("\n(replayed from recordings/, not a live call)");
}

export function verdict(pass: boolean, why: string): void {
  console.log(`${pass ? "PASS" : "FAIL"}  ${why}`);
}

export function output(r: Result): void {
  console.log(`\n--- ${r.where} output ---`);
  console.log(r.text.length > 900 ? r.text.slice(0, 900) + "\n[…truncated]" : r.text);
}

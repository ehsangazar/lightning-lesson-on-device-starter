// Two tasks, chosen so the first one succeeds locally and the second one does
// not. The gap between them IS the lesson; a demo where the small model wins
// twice teaches nothing you can act on.

export interface Task {
  id: string;
  title: string;
  /** What makes this task cheap or expensive to get wrong. */
  note: string;
  system: string;
  prompt: string;
  /** Graded automatically so the cliff is visible without me arguing for it. */
  check: (output: string) => { pass: boolean; why: string };
}

const TICKET = `From: priya.n@northwind.example
Subject: still charged after cancelling

Hi, I cancelled the Pro plan on the 14th of June but I was charged
GBP 49.00 again on the 1st of July. Order reference NW-88213. I have
tried the in-app chat twice and got nowhere. I would like the refund
back on the original Visa ending 4471. This is the second billing
problem this year and I am close to moving to a competitor.`;

/** Task one: bounded extraction. Fixed schema, all facts present in the text. */
const extract: Task = {
  id: "extract",
  title: "Pull five fields out of a support ticket",
  note: "Bounded, schema is fixed, every answer is present verbatim in the input. This is the shape a small model owns.",
  system:
    'You extract fields from support tickets. Reply with JSON only, no prose, no code fence. Keys exactly: order_ref, amount_gbp, card_last4, sentiment, wants_refund. sentiment is one of "positive", "neutral", "negative". wants_refund is a boolean.',
  prompt: TICKET,
  check(output) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(output.replace(/^```(?:json)?|```$/gm, "").trim());
    } catch {
      return { pass: false, why: "output was not valid JSON" };
    }
    const wants = [
      ["order_ref", "NW-88213"],
      ["card_last4", "4471"],
      ["sentiment", "negative"],
    ] as const;
    for (const [key, expected] of wants) {
      const got = String(parsed[key] ?? "").toLowerCase();
      if (!got.includes(expected.toLowerCase())) {
        return { pass: false, why: `${key} was "${parsed[key]}", expected ${expected}` };
      }
    }
    if (Number(parsed.amount_gbp) !== 49) {
      return { pass: false, why: `amount_gbp was "${parsed.amount_gbp}", expected 49` };
    }
    if (parsed.wants_refund !== true) {
      return { pass: false, why: `wants_refund was "${parsed.wants_refund}", expected true` };
    }
    return { pass: true, why: "all five fields correct" };
  },
};

/**
 * Task two: the same domain, one step harder. Overlapping rules that must be
 * applied in precedence order, with one deliberate trap (rule 4 outranks rule 2
 * and most small models take the first match and stop).
 *
 * Correct answer: GBP 12.00.
 *   Base is 8.00 (rule 1, 3.4kg is over 2kg).
 *   Rule 2 would waive it, order is 62.00 which is over 50.
 *   Rule 4 outranks rule 2 for offshore postcodes, and IV51 is offshore.
 *   So the waiver does not apply and the offshore surcharge does: 8.00 + 4.00.
 */
const rules: Task = {
  id: "rules",
  title: "Apply five overlapping shipping rules in precedence order",
  note: "Same domain, one step harder: multi-hop precedence with a trap. This is where a 3B model stops being reliable.",
  system:
    "You compute shipping fees. Think it through, then end your reply with a final line of exactly: TOTAL: <amount> where amount is like 12.00",
  prompt: `Shipping rules, listed in ascending order of precedence (a later rule overrides an earlier one where they conflict):

1. Base shipping is GBP 4.00, or GBP 8.00 if the parcel weighs more than 2kg.
2. Orders over GBP 50.00 ship free.
3. Fragile parcels add GBP 2.50.
4. Offshore postcodes (anything starting HS, IV, KA27, KW, PA20-PA78, PH42-PH44, ZE) always pay base shipping, and add a GBP 4.00 offshore surcharge.
5. Orders placed by Trade accounts get 50% off the offshore surcharge only.

Order:
- Weight: 3.4kg
- Order value: GBP 62.00
- Fragile: no
- Postcode: IV51 9XR
- Account type: personal

What does this order pay for shipping?`,
  check(output) {
    const m = output.match(/TOTAL:\s*£?\s*([\d.]+)/i);
    if (!m) return { pass: false, why: "no TOTAL: line in the output" };
    const total = Number(m[1]);
    if (Math.abs(total - 12) < 0.001) return { pass: true, why: "12.00 is correct" };
    if (Math.abs(total) < 0.001) {
      return { pass: false, why: "answered 0.00: took rule 2 and stopped, missing that rule 4 outranks it" };
    }
    if (Math.abs(total - 8) < 0.001) {
      return { pass: false, why: "answered 8.00: applied base but dropped the offshore surcharge" };
    }
    return { pass: false, why: `answered ${total.toFixed(2)}, expected 12.00` };
  },
};

export const TASKS: Task[] = [extract, rules];
export const byId = (id: string): Task => {
  const t = TASKS.find((x) => x.id === id);
  if (!t) throw new Error(`No task "${id}". Known: ${TASKS.map((x) => x.id).join(", ")}`);
  return t;
};

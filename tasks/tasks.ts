// Two jobs, picked so the small model gets the first one right and the second
// one wrong. The gap between them IS the lesson. A demo where the small model
// wins twice teaches you nothing you can act on.

export interface Task {
  id: string;
  title: string;
  /** Two or three plain words, for the grid at the end of `npm run cliff`. */
  short: string;
  /** What makes this job cheap or expensive to get wrong. */
  note: string;
  system: string;
  prompt: string;
  /** Marked by code, so you can see it break without taking my word for it. */
  check: (output: string) => { pass: boolean; why: string };
}

const TICKET = `From: priya.n@northwind.example
Subject: still charged after cancelling

Hi, I cancelled the Pro plan on the 14th of June but I was charged
GBP 49.00 again on the 1st of July. Order reference NW-88213. I have
tried the in-app chat twice and got nowhere. I would like the refund
back on the original Visa ending 4471. This is the second billing
problem this year and I am close to moving to a competitor.`;

/** Job one: pull out facts. Same five fields every time, all of them in the text. */
const extract: Task = {
  id: "extract",
  short: "pull out facts",
  title: "Pull five facts out of a support email",
  note: "Short, always the same five fields, and every answer is written in the email word for word. One step. This is the kind of job a small model does well.",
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
 * Job two: same subject, one step harder. Five rules that overlap, where a later
 * rule beats an earlier one, and one deliberate trap: rule 4 beats rule 2, and
 * most small models take the first rule that matches and stop.
 *
 * The right answer is GBP 12.00:
 *   Base is 8.00, because 3.4kg is over 2kg (rule 1).
 *   Rule 2 would make it free, since 62.00 is over 50.00.
 *   But rule 4 beats rule 2 for offshore (island) postcodes, and IV51 is one.
 *   So it is not free, and the extra 4.00 applies too: 8.00 + 4.00.
 *
 * The wording sent to the model is deliberately left alone. It is the actual
 * experiment, and rewording it would quietly change the result.
 */
const rules: Task = {
  id: "rules",
  short: "apply the rules",
  title: "Work out shipping when five rules overlap",
  note: "Same subject, one step harder: rules that override each other, with a trap. This is where a small model stops being reliable.",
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
    if (!m) return { pass: false, why: "no TOTAL: line in the answer" };
    const total = Number(m[1]);
    if (Math.abs(total - 12) < 0.001) return { pass: true, why: "12.00 is correct" };
    if (Math.abs(total) < 0.001) {
      return { pass: false, why: "said 0.00: used rule 2 and stopped, never noticed rule 4 beats it" };
    }
    if (Math.abs(total - 8) < 0.001) {
      return { pass: false, why: "said 8.00: got the base price right but forgot the offshore (island) charge" };
    }
    return { pass: false, why: `said ${total.toFixed(2)}, the right answer is 12.00` };
  },
};

export const TASKS: Task[] = [extract, rules];
export const byId = (id: string): Task => {
  const t = TASKS.find((x) => x.id === id);
  if (!t) throw new Error(`No job called "${id}". Try: ${TASKS.map((x) => x.id).join(", ")}`);
  return t;
};

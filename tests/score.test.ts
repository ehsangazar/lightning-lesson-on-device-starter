import { describe, expect, it } from "vitest";
import { score } from "../src/score.ts";
import { byId } from "../tasks/tasks.ts";

describe("the right-sizing rule", () => {
  it("sends a high-volume, high-privacy, single-step task local", () => {
    const r = score({ latency: "high", privacy: "high", volume: 1_000_000, steps: 1, offline: false });
    expect(r.verdict).toBe("LOCAL");
  });

  it("lets dependent steps veto everything else", () => {
    // Same task as above except for the reasoning depth. If the veto is not
    // strong enough to flip this, the rule is decoration.
    const r = score({ latency: "high", privacy: "high", volume: 1_000_000, steps: 4, offline: false });
    expect(r.verdict).not.toBe("LOCAL");
  });

  it("sends a low-volume, low-stakes, deep-reasoning task to the frontier", () => {
    const r = score({ latency: "low", privacy: "low", volume: 500, steps: 4, offline: false });
    expect(r.verdict).toBe("FRONTIER");
  });

  it("treats an offline requirement as close to decisive", () => {
    const r = score({ latency: "low", privacy: "low", volume: 10, steps: 1, offline: true });
    expect(r.verdict).toBe("LOCAL");
  });
});

describe("the graders", () => {
  it("passes a correct extraction", () => {
    const t = byId("extract");
    const good = JSON.stringify({
      order_ref: "NW-88213",
      amount_gbp: 49,
      card_last4: "4471",
      sentiment: "negative",
      wants_refund: true,
    });
    expect(t.check(good).pass).toBe(true);
  });

  it("rejects an extraction that invents a field value", () => {
    const t = byId("extract");
    const bad = JSON.stringify({
      order_ref: "NW-00000",
      amount_gbp: 49,
      card_last4: "4471",
      sentiment: "negative",
      wants_refund: true,
    });
    expect(t.check(bad).pass).toBe(false);
  });

  it("accepts 12.00 on the rules task and names the two common wrong answers", () => {
    const t = byId("rules");
    expect(t.check("reasoning\nTOTAL: 12.00").pass).toBe(true);
    expect(t.check("TOTAL: 0.00").why).toContain("rule 2");
    expect(t.check("TOTAL: 8.00").why).toContain("offshore");
  });

  it("fails an answer with no TOTAL line at all", () => {
    const t = byId("rules");
    expect(t.check("It depends on several factors.").pass).toBe(false);
  });
});

describe("the conflict case, which is the interesting one", () => {
  it("names the conflict when a task must be offline but is too deep for the model", () => {
    const r = score({ latency: "low", privacy: "high", volume: 10, steps: 5, offline: true });
    expect(r.verdict).toContain("TOO DEEP");
    expect(r.verdict).toContain("Decompose");
  });
});

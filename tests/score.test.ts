import { describe, expect, it } from "vitest";
import { score } from "../src/score.ts";
import { byId } from "../tasks/tasks.ts";

describe("the rule for choosing a model", () => {
  it("keeps a high-volume, private, one-step job on the laptop", () => {
    const r = score({ latency: "high", privacy: "high", volume: 1_000_000, steps: 1, offline: false });
    expect(r.verdict).toBe("LOCAL");
  });

  it("lets steps of thinking beat everything else", () => {
    // Same job as above, only harder to think through. If that is not enough to
    // flip the answer, the rule is decoration.
    const r = score({ latency: "high", privacy: "high", volume: 1_000_000, steps: 4, offline: false });
    expect(r.verdict).not.toBe("LOCAL");
  });

  it("sends a low-volume, low-stakes, hard-thinking job to the top model", () => {
    const r = score({ latency: "low", privacy: "low", volume: 500, steps: 4, offline: false });
    expect(r.verdict).toBe("USE THE TOP MODEL");
  });

  it("treats \"must work with no internet\" as close to decisive", () => {
    const r = score({ latency: "low", privacy: "low", volume: 10, steps: 1, offline: true });
    expect(r.verdict).toBe("LOCAL");
  });
});

describe("the graders", () => {
  it("passes a correct answer", () => {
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

  it("rejects an answer that makes a value up", () => {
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

  it("accepts 12.00 on the rules job and names the two common wrong answers", () => {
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

describe("the case where the two rules clash, which is the interesting one", () => {
  it("says so when a job must work offline but is too hard for a small model", () => {
    const r = score({ latency: "low", privacy: "high", volume: 10, steps: 5, offline: true });
    expect(r.verdict).toContain("TOO HARD");
    expect(r.verdict).toContain("Break the job");
  });
});

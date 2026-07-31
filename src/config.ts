// Every number the demo prints comes from here. One file to check before a live run.

export type Tier = "local" | "cheap" | "frontier";

/**
 * Three tiers, not two, and that is the whole finding.
 *
 * The usual framing is "your laptop versus the cloud". Measured, the line does
 * not fall there: a cheap hosted model fails the same tasks the local model
 * fails, in the same way. The axis that matters is model capability against
 * dependent reasoning steps, and *where it runs* is a separate question you get
 * to answer on cost and privacy once capability is settled.
 */
export interface TierConfig {
  id: Tier;
  label: string;
  model: string;
  baseUrl: string;
  /** null for local, which is billed in electricity rather than tokens. */
  price: { in: number; out: number } | null;
}

/**
 * The local model is PINNED to an exact tag. "qwen2.5" without the tag would
 * silently follow whatever Ollama last pulled, which is how a rehearsed demo
 * becomes a different demo on the night. Q4_K_M, ~2.4GB resident.
 */
export const OLLAMA_HOST = process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434";

/**
 * USD per 1M tokens. These move. Check them against the provider's pricing page
 * on the morning of any talk where you put them on a slide, and treat a stale
 * price as a wrong price rather than a rounding error.
 *
 * Last checked: 2026-07-31, via OpenRouter.
 */
export const TIERS: Record<Tier, TierConfig> = {
  local: {
    id: "local",
    label: "local 3B (4-bit)",
    model: process.env.LOCAL_MODEL ?? "qwen2.5:3b",
    baseUrl: OLLAMA_HOST,
    price: null,
  },
  cheap: {
    id: "cheap",
    label: "cheap hosted",
    model: process.env.CHEAP_MODEL ?? "openai/gpt-4o-mini",
    baseUrl: process.env.FRONTIER_BASE_URL ?? "https://openrouter.ai/api/v1",
    price: { in: 0.15, out: 0.6 },
  },
  frontier: {
    id: "frontier",
    label: "frontier",
    model: process.env.FRONTIER_MODEL ?? "openai/gpt-4o",
    baseUrl: process.env.FRONTIER_BASE_URL ?? "https://openrouter.ai/api/v1",
    price: { in: 2.5, out: 10 },
  },
};

/** OpenRouter by default: one key for every hosted model, OpenAI-shaped API. */
export const API_KEY = process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY ?? "";

/**
 * Local inference is not free, it is just not billed. Roughly 30W under load on
 * an Apple silicon laptop, about 0.001 US cents per minute at UK domestic rates.
 * It rounds to zero against any API price, and saying that out loud is more
 * honest than printing "$0.00" and implying the machine ran on nothing.
 */
export const LOCAL_IS_BILLED_IN = "electricity, ~30W under load, rounds to zero";

/** temperature 0 everywhere. A demo that reruns differently is not a demo. */
export const DETERMINISM = { temperature: 0, seed: 42 } as const;

/**
 * Replay mode. `DEMO_REPLAY=1 npm run cliff` reads recordings/ instead of
 * calling anything, so the talk survives a dead venue network or a rate limit.
 * Record fresh ones with `npm run record` while the network still works.
 */
export const REPLAY = process.env.DEMO_REPLAY === "1";

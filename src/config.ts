// Every number the demo prints comes from here. One file to check before a live run.

export type Tier = "local" | "cheap" | "frontier";

/**
 * Three models, not two, and that is the whole finding.
 *
 * People usually frame this as "your laptop versus the cloud". When you measure
 * it, the line is not there: the cheap cloud model breaks on the same jobs the
 * laptop breaks on, in the same way. What matters is how smart the model is
 * against how many steps of thinking the job needs. Where it runs is a separate
 * question, and an easier one, that you answer afterwards on cost and privacy.
 */
export interface TierConfig {
  id: Tier;
  label: string;
  model: string;
  baseUrl: string;
  /** null for the laptop, which costs electricity rather than a fee per call. */
  price: { in: number; out: number } | null;
}

/**
 * The local model name is written out in full on purpose. "qwen2.5" without the
 * ":3b" would quietly use whatever you downloaded last, which is how a demo you
 * practised turns into a different demo on the night. About 1.9GB on disk.
 */
export const OLLAMA_HOST = process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434";

/**
 * US dollars per 1 million words in or out. These prices change. Check them on
 * the provider's own page the morning of any talk where they go on a slide. An
 * out-of-date price is simply a wrong price.
 *
 * Last checked: 2026-07-31, via OpenRouter. The two GPT prices were checked on
 * OpenRouter on 2026-12-30.
 */
export const TIERS: Record<Tier, TierConfig> = {
  local: {
    id: "local",
    label: "small, your laptop",
    model: process.env.LOCAL_MODEL ?? "qwen2.5:3b",
    baseUrl: OLLAMA_HOST,
    price: null,
  },
  cheap: {
    id: "cheap",
    label: "cheap, cloud",
    model: process.env.CHEAP_MODEL ?? "openai/gpt-6-luna",
    baseUrl: process.env.FRONTIER_BASE_URL ?? "https://openrouter.ai/api/v1",
    price: { in: 0.1, out: 0.5 },
  },
  frontier: {
    id: "frontier",
    label: "top model, cloud",
    model: process.env.FRONTIER_MODEL ?? "openai/gpt-5.4-mini",
    baseUrl: process.env.FRONTIER_BASE_URL ?? "https://openrouter.ai/api/v1",
    price: { in: 0.75, out: 4.5 },
  },
};

/** OpenRouter by default: one key that works for every cloud model here. */
export const API_KEY = process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY ?? "";

/**
 * Running it on your laptop is not free, it just is not billed. Roughly 30W
 * while it works, about 0.001 US cents a minute at UK electricity prices. Next
 * to any API price that rounds to nothing, and saying so is more honest than
 * printing "$0.00" and pretending the laptop ran on air.
 */
export const LOCAL_IS_BILLED_IN = "electricity, ~30W under load, rounds to zero";

/** Lowest randomness everywhere. A demo that answers differently each run is not a demo. */
export const DETERMINISM = { temperature: 0, seed: 42 } as const;

/**
 * Replay mode. `DEMO_REPLAY=1 npm run cliff` reads the saved answers in
 * recordings/ instead of calling anything, so the talk survives dead wifi.
 * Save fresh ones with `npm run record` while the internet still works.
 */
export const REPLAY = process.env.DEMO_REPLAY === "1";

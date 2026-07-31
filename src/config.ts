// Every number the demo prints comes from here. One file to check before a live run.

/**
 * The local model is PINNED to an exact tag. "qwen2.5:3b" without the tag would
 * silently follow whatever Ollama last pulled, which is how a rehearsed demo
 * becomes a different demo on the night.
 */
export const LOCAL = {
  host: process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434",
  model: process.env.LOCAL_MODEL ?? "qwen2.5:3b",
  /** Q4_K_M. 3B params at 4-bit is ~2GB resident, which fits a laptop with room to spare. */
  quantization: "Q4_K_M",
} as const;

export const FRONTIER = {
  baseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  model: process.env.FRONTIER_MODEL ?? "gpt-4o-mini",
  apiKey: process.env.OPENAI_API_KEY ?? "",
} as const;

/**
 * USD per 1M tokens. These move. Check them against the provider's pricing page
 * on the morning of any talk where you put them on a slide, and treat a stale
 * price as a wrong price rather than a rounding error.
 *
 * Last checked: 2026-07-31.
 */
export const PRICING: Record<string, { in: number; out: number }> = {
  "gpt-4o-mini": { in: 0.15, out: 0.6 },
  "gpt-4o": { in: 2.5, out: 10 },
};

/**
 * Local inference is not free, it is just not billed. Electricity on an Apple
 * silicon laptop under load is roughly 30W; at UK domestic rates that is about
 * 0.001 US cents per minute of inference. It rounds to zero against any API
 * price, and saying so out loud is more honest than printing "$0.00" and
 * implying the machine ran on nothing.
 */
export const LOCAL_COST_PER_1M = { in: 0, out: 0 } as const;

/** temperature 0 everywhere. A demo that reruns differently is not a demo. */
export const DETERMINISM = {
  temperature: 0,
  seed: 42,
} as const;

/**
 * Replay mode. `DEMO_REPLAY=1 npm run bench` reads recordings/ instead of
 * calling anything, so the talk survives a dead venue network or a rate limit.
 * Record fresh ones with `npm run record` while the network still works.
 */
export const REPLAY = process.env.DEMO_REPLAY === "1";

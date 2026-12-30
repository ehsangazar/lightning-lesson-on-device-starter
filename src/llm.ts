// One seam over all three tiers. Everything else in the repo talks to this and
// stays ignorant of which side of the network it is on.

import { API_KEY, DETERMINISM, OLLAMA_HOST, REPLAY, TIERS, type Tier } from "./config.ts";
import { readRecording } from "./recordings.ts";

export interface Result {
  tier: Tier;
  model: string;
  text: string;
  promptTokens: number;
  outputTokens: number;
  /** Wall clock for the whole call. What the audience feels. */
  msTotal: number;
  /** Output tokens per second. */
  tokensPerSecond: number;
  /** USD for this single call. */
  cost: number;
  replayed: boolean;
}

function usd(tier: Tier, inTok: number, outTok: number): number {
  const p = TIERS[tier].price;
  if (!p) return 0;
  return (inTok / 1_000_000) * p.in + (outTok / 1_000_000) * p.out;
}

async function callLocal(prompt: string, system?: string): Promise<Result> {
  const cfg = TIERS.local;
  const started = performance.now();

  const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: cfg.model,
      prompt,
      system,
      stream: false,
      options: { temperature: DETERMINISM.temperature, seed: DETERMINISM.seed },
    }),
  }).catch((cause) => {
    throw new Error(`Could not reach Ollama at ${OLLAMA_HOST}. Is it running? Try: ollama serve`, { cause });
  });

  if (!res.ok) {
    throw new Error(`Ollama returned ${res.status}. Is "${cfg.model}" pulled? Try: ollama pull ${cfg.model}`);
  }

  const body = (await res.json()) as {
    response: string;
    prompt_eval_count?: number;
    eval_count?: number;
    eval_duration?: number;
  };
  const outputTokens = body.eval_count ?? 0;
  // eval_duration is nanoseconds and excludes model load, so it is the fair
  // throughput number. msTotal is the one the audience experiences.
  const evalSeconds = (body.eval_duration ?? 0) / 1e9;

  return {
    tier: "local",
    model: cfg.model,
    text: body.response.trim(),
    promptTokens: body.prompt_eval_count ?? 0,
    outputTokens,
    msTotal: performance.now() - started,
    tokensPerSecond: evalSeconds > 0 ? outputTokens / evalSeconds : 0,
    cost: 0,
    replayed: false,
  };
}

async function callHosted(tier: Tier, prompt: string, system?: string): Promise<Result> {
  const cfg = TIERS[tier];
  if (!API_KEY) {
    throw new Error(
      "No OPENROUTER_API_KEY (or OPENAI_API_KEY) set. Either export one, or run with DEMO_REPLAY=1 to use recordings/.",
    );
  }

  const started = performance.now();
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: cfg.model,
      temperature: DETERMINISM.temperature,
      seed: DETERMINISM.seed,
      // These models only honour a custom temperature with reasoning off.
      ...(/gpt-(6-luna|5\.4-mini)$/.test(cfg.model) ? { reasoning_effort: "none" } : {}),
      messages: [
        ...(system ? [{ role: "system", content: system }] : []),
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) throw new Error(`${cfg.model} returned ${res.status}: ${await res.text()}`);

  const body = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage: { prompt_tokens: number; completion_tokens: number };
  };
  const msTotal = performance.now() - started;
  const outputTokens = body.usage.completion_tokens;

  return {
    tier,
    model: cfg.model,
    text: body.choices[0].message.content.trim(),
    promptTokens: body.usage.prompt_tokens,
    outputTokens,
    msTotal,
    // Includes the round trip on purpose: the round trip is the thing being compared.
    tokensPerSecond: outputTokens / (msTotal / 1000),
    cost: usd(tier, body.usage.prompt_tokens, outputTokens),
    replayed: false,
  };
}

/**
 * `id` names the recording used when DEMO_REPLAY=1. Give every call site a
 * stable id or replay mode cannot find it.
 */
export async function run(id: string, tier: Tier, prompt: string, system?: string): Promise<Result> {
  if (REPLAY) return { ...(await readRecording(id, tier)), replayed: true };
  return tier === "local" ? callLocal(prompt, system) : callHosted(tier, prompt, system);
}

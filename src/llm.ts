// One seam over both providers. Everything else in the repo talks to this and
// stays ignorant of which side of the network it is on.

import { DETERMINISM, FRONTIER, LOCAL, LOCAL_COST_PER_1M, PRICING, REPLAY } from "./config.ts";
import { readRecording } from "./recordings.ts";

export type Where = "local" | "frontier";

export interface Result {
  where: Where;
  model: string;
  text: string;
  promptTokens: number;
  outputTokens: number;
  /** Wall clock for the whole call, including any model load. */
  msTotal: number;
  /** Output tokens per second. The number people actually feel. */
  tokensPerSecond: number;
  /** USD for this single call. */
  cost: number;
  replayed: boolean;
}

function usd(model: string, where: Where, inTok: number, outTok: number): number {
  const p = where === "local" ? LOCAL_COST_PER_1M : PRICING[model];
  if (!p) throw new Error(`No pricing for "${model}". Add it to PRICING in src/config.ts.`);
  return (inTok / 1_000_000) * p.in + (outTok / 1_000_000) * p.out;
}

async function callLocal(prompt: string, system?: string): Promise<Result> {
  const started = performance.now();
  const res = await fetch(`${LOCAL.host}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: LOCAL.model,
      prompt,
      system,
      stream: false,
      options: { temperature: DETERMINISM.temperature, seed: DETERMINISM.seed },
    }),
  }).catch((cause) => {
    throw new Error(
      `Could not reach Ollama at ${LOCAL.host}. Is it running? Try: ollama serve`,
      { cause },
    );
  });

  if (!res.ok) {
    throw new Error(`Ollama returned ${res.status}. Is "${LOCAL.model}" pulled? Try: ollama pull ${LOCAL.model}`);
  }

  const body = (await res.json()) as {
    response: string;
    prompt_eval_count?: number;
    eval_count?: number;
    eval_duration?: number;
  };
  const msTotal = performance.now() - started;
  const outputTokens = body.eval_count ?? 0;

  // Ollama reports eval_duration in nanoseconds and it excludes model load, so
  // it is the fair number for tokens/sec. msTotal is what the audience feels.
  const evalSeconds = (body.eval_duration ?? 0) / 1e9;

  return {
    where: "local",
    model: LOCAL.model,
    text: body.response.trim(),
    promptTokens: body.prompt_eval_count ?? 0,
    outputTokens,
    msTotal,
    tokensPerSecond: evalSeconds > 0 ? outputTokens / evalSeconds : 0,
    cost: usd(LOCAL.model, "local", body.prompt_eval_count ?? 0, outputTokens),
    replayed: false,
  };
}

async function callFrontier(prompt: string, system?: string): Promise<Result> {
  if (!FRONTIER.apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set. Either export it, or run with DEMO_REPLAY=1 to use recordings/.",
    );
  }

  const started = performance.now();
  const res = await fetch(`${FRONTIER.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${FRONTIER.apiKey}`,
    },
    body: JSON.stringify({
      model: FRONTIER.model,
      temperature: DETERMINISM.temperature,
      seed: DETERMINISM.seed,
      messages: [
        ...(system ? [{ role: "system", content: system }] : []),
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Frontier API returned ${res.status}: ${await res.text()}`);
  }

  const body = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage: { prompt_tokens: number; completion_tokens: number };
  };
  const msTotal = performance.now() - started;
  const outputTokens = body.usage.completion_tokens;

  return {
    where: "frontier",
    model: FRONTIER.model,
    text: body.choices[0].message.content.trim(),
    promptTokens: body.usage.prompt_tokens,
    outputTokens,
    msTotal,
    // No server-side timing is exposed, so this includes the round trip. That is
    // the point: the round trip is the cost being compared.
    tokensPerSecond: outputTokens / (msTotal / 1000),
    cost: usd(FRONTIER.model, "frontier", body.usage.prompt_tokens, outputTokens),
    replayed: false,
  };
}

/**
 * `id` names the recording used when DEMO_REPLAY=1. Give every call site a
 * stable id or replay mode cannot find it.
 */
export async function run(
  id: string,
  where: Where,
  prompt: string,
  system?: string,
): Promise<Result> {
  if (REPLAY) {
    const recorded = await readRecording(id, where);
    return { ...recorded, replayed: true };
  }
  return where === "local" ? callLocal(prompt, system) : callFrontier(prompt, system);
}

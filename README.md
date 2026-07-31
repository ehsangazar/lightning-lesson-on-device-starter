# on-device-starter

The takeaway repo for the Lightning Lesson **On-Device LLMs: Ship Models to the
Edge in 2026** (4 August 2026).

Two questions, both runnable:

1. **Does this task belong on a local model at all?** `npm run bench` puts a
   quantized 3B model, a cheap hosted model and a frontier model side by side on
   the same scoped task and prints latency, tokens/sec and cost per call.
2. **Where does the small model stop being reliable?** `npm run cliff` runs a task
   one step deeper and shows exactly where each tier falls over.

The second question is the one worth your evening. Everyone demonstrates the
first.

The measured answer to the second one is not the one the pitch usually gives: the
**cheap hosted model fails the same task the laptop fails, in the same way**. The
line is model capability against dependent reasoning steps, not laptop versus
cloud. Decide capability first, location second.

## Quick start

```bash
brew install ollama && ollama serve
ollama pull qwen2.5:3b
npm install
npm run cliff
```

`cliff` needs `OPENROUTER_API_KEY` for the two hosted tiers. Without one, run
`DEMO_REPLAY=1 npm run cliff` to use the checked-in recordings, which touch
nothing over the network.

Read [runbook.md](./runbook.md) next. It is nine steps with every command written
out, plus the measured numbers and the one that did not go the way the pitch
usually goes.

## The rule

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
```

Score a task on latency sensitivity, privacy exposure, call volume and dependent
reasoning steps. Dependent steps is a veto: three or more sends it to the frontier
no matter how much the other three want it local. `--offline` is a hard
constraint rather than a weight, and combining it with deep reasoning returns a
conflict rather than a false answer.

## Layout

| Path | What it is |
|---|---|
| `src/config.ts` | Every number the demo prints, and the three tier definitions. Pinned model tags, prices, determinism settings. Check this file before a live run. |
| `src/llm.ts` | One seam over Ollama and OpenRouter. Zero SDK dependencies, just `fetch`. |
| `tasks/tasks.ts` | The two tasks and their automatic graders. |
| `src/bench.ts` | Demo one: same task, all three tiers, side by side. |
| `src/cliff.ts` | Demo two: where each tier falls over, and where the line really is. |
| `src/score.ts` | The right-sizing rule, as code. |
| `src/record.ts` | Records live responses so the demo survives a dead network. |

No runtime dependencies. TypeScript runs natively on Node 20+ via
`--experimental-strip-types`.

## Licence

MIT. Take it apart.

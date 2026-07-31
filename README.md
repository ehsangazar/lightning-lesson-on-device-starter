# on-device-starter

The takeaway repo for the Lightning Lesson **On-Device LLMs: Ship Models to the
Edge in 2026** (4 August 2026).

Two questions, both runnable:

1. **Does this task belong on a local model at all?** `npm run bench` puts a
   quantized 3B model and a frontier API side by side on the same scoped task and
   prints latency, tokens/sec and cost per call.
2. **Where does the local model stop being reliable?** `npm run cliff` runs the
   same model on a task one step harder and shows it fail, in a specific and
   repeatable way.

The second question is the one worth your evening. Everyone demonstrates the
first.

## Quick start

```bash
brew install ollama && ollama serve
ollama pull qwen2.5:3b
npm install
npm run cliff
```

`cliff` needs `OPENAI_API_KEY` for the frontier half. Without one, run
`DEMO_REPLAY=1 npm run cliff` to use the checked-in recordings.

Read [runbook.md](./runbook.md) next. It is nine steps with every command written
out, plus the measured numbers and the one that did not go the way the pitch
usually goes.

## The rule

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
```

Score a task on latency sensitivity, privacy exposure, call volume and dependent
reasoning steps. The fourth is a veto: three or more dependent steps sends it to
the frontier no matter how much the other three want it local.

## Layout

| Path | What it is |
|---|---|
| `src/config.ts` | Every number the demo prints. Pinned model tags, prices, determinism settings. Check this file before a live run. |
| `src/llm.ts` | One seam over Ollama and the frontier API. Zero SDK dependencies, just `fetch`. |
| `tasks/tasks.ts` | The two tasks and their automatic graders. |
| `src/bench.ts` | Demo one: same task, both sides, side by side. |
| `src/cliff.ts` | Demo two: where the small model falls over. |
| `src/score.ts` | The right-sizing rule, as code. |
| `src/record.ts` | Records live responses so the demo survives a dead network. |

No runtime dependencies. TypeScript runs natively on Node 20+ via
`--experimental-strip-types`.

## Licence

MIT. Take it apart.

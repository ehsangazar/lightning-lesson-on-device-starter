# on-device-starter

The takeaway repo for the Lightning Lesson **On-Device LLMs: Ship Models to the
Edge in 2026** (4 August 2026).

Two questions, both of which you can run:

1. **Should this job go to a model on your own machine at all?** `npm run bench`
   puts a small model on your laptop, a cheap cloud model and the top cloud model
   side by side on the same job, and prints how long each took, how fast it
   wrote, and what it cost.
2. **Where does the small model stop coping?** `npm run cliff` gives all three a
   job that needs one more step of thinking, and shows exactly where each one
   breaks.

The second question is the one worth your evening. Everyone demonstrates the
first.

And the answer to the second one is not the one you usually hear: the **cheap
cloud model breaks on the same job the laptop breaks on, in the same way**. So
the line is not laptop versus cloud. It is how smart the model is against how
many steps of thinking the job needs. Choose how smart first, and where it runs
second.

## Quick start

```bash
brew install ollama && ollama serve
ollama pull qwen2.5:3b
npm install
npm run cliff
```

`cliff` needs an `OPENROUTER_API_KEY` for the two cloud models. If you don't have
one, run `DEMO_REPLAY=1 npm run cliff` instead. That uses the answers saved in
the repo and calls nothing over the internet.

Read [runbook.md](./runbook.md) next. It's nine steps with every command written
out, plus the real numbers, including the one that didn't go the way this is
usually pitched.

## The rule

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
```

Score a job on four things: does it need to be fast, is the data private, how
many calls a month, and how many steps of thinking it takes. That last one beats
the other three: three steps or more and it goes to the top model, however much
the other three want it on your laptop. `--offline` isn't scored at all, it's a
hard rule, and asking for offline *and* deep thinking gives you an honest "these
two don't fit" rather than a made-up answer.

## What's in here

| Path | What it is |
|---|---|
| `src/config.ts` | Every number the demo prints, and the three model settings. Model names, prices, randomness settings. Check this file before running it live. |
| `src/llm.ts` | The one place that talks to Ollama and OpenRouter. No libraries, just `fetch`. |
| `tasks/tasks.ts` | The two jobs and the code that marks them. |
| `src/bench.ts` | Demo one: same job, all three models, side by side. |
| `src/cliff.ts` | Demo two: where each model breaks, and where the line really is. |
| `src/score.ts` | The rule above, as code you can run. |
| `src/record.ts` | Saves real answers so the demo still works if the wifi dies. |

Nothing to install beyond the repo itself. TypeScript runs directly on Node 20+.

## Licence

MIT. Take it apart.

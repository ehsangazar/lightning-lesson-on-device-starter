# The runbook

Nine steps, every command written out. Copy them rather than admire them. The
point of this repo is that "try it" is a command, not an afternoon.

All numbers measured on an **Apple M4, 32GB, Ollama 0.13.5, `qwen2.5:3b` (Q4_K_M),
hosted models via OpenRouter, 2026-07-31**. Yours will differ, and that is the
exercise: the rule at the end is only worth anything against numbers you measured.

---

## 1. Get a model on the machine

```bash
brew install ollama          # or https://ollama.com/download
ollama serve                 # leave running
ollama pull qwen2.5:3b
```

2.4GB on disk. **Pin the tag.** `qwen2.5` without `:3b` follows whatever you last
pulled, which is how a rehearsed demo becomes a different demo.

## 2. Confirm it is on the GPU, not the CPU

```bash
ollama ps
```

Look for `100% GPU` in the PROCESSOR column. On CPU you see a third of the
throughput and conclude local models are hopeless, which would be a conclusion
about your configuration rather than about the model.

## 3. Get a baseline throughput number

```bash
ollama run qwen2.5:3b --verbose "Write one sentence about tides."
```

Read `eval rate`. On the M4 this is **~40 tokens/sec**. Write yours down; every
later judgement leans on it.

## 4. Run the scoped task across all three tiers

```bash
npm install
export OPENROUTER_API_KEY=sk-or-...
npm run bench
```

A support ticket in, five fields out, graded automatically. All three tiers get
it right, every time, at temperature 0.

## 5. Find the cliff

```bash
npm run cliff
```

Same domain, same output format, similar length. The only thing that changes is
the number of **dependent reasoning steps**.

## 6. Push it further yourself

Edit `tasks/tasks.ts` and add a third task between the two in difficulty. Binary
search for the edge. Where it lands is a property of *your* task shape, not a
number you can read off a benchmark table.

## 7. Record a fallback before you rely on it

```bash
npm run record
DEMO_REPLAY=1 npm run cliff        # nothing is called
```

Re-record whenever a prompt or a model tag changes, or replay will show an answer
to a question you are no longer asking.

## 8. Score a real task from your own backlog

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
npm run score -- --latency=low --privacy=low --volume=500 --steps=4
npm run score -- --privacy=high --steps=5 --offline
```

Four axes: latency sensitivity, privacy exposure, call volume, dependent steps.
Dependent steps is a veto. `--offline` is a hard constraint rather than a weight,
because no score beats an API you cannot reach. The third command above is the
interesting one: it returns a conflict rather than an answer, and tells you to
decompose the task.

## 9. Decide, then measure anyway

The rule is not a substitute for measuring. It stops you building the wrong thing
for a week before you measure.

---

## What the numbers showed, including the two inconvenient ones

Measured, `extract` task:

| | local 3B (4-bit) | cheap hosted | frontier |
|---|---|---|---|
| model | `qwen2.5:3b` | `gpt-4o-mini` | `gpt-4o` |
| latency | 5856ms | 1566ms | 1173ms |
| tokens/sec | 11.6 | 33.2 | 44.3 |
| cost / 1M calls | **$0** | $58 | $960 |
| data leaves the box | **no** | yes | yes |

**Cost collapses.** Not "gets cheaper": it goes to zero and stays zero at any
volume. That is the strongest argument for local and it does not depend on your
hardware.

**Privacy collapses.** The ticket never leaves the machine. Nothing to negotiate
with a DPO, nothing in a sub-processor list, nothing to breach.

### Inconvenient thing one: latency does not collapse

On a laptop it goes the wrong way. Local took **3.7x longer** than the cheap
hosted model on the same task. Their hardware beats your laptop by more than the
round trip costs you.

Local wins on latency when the network is bad, absent, or the payload is large,
and not reliably otherwise. Anyone who says local is faster full stop has batched
their workload, run on a real GPU, or not measured. Do step 3 before you put a
latency claim in a design document.

### Inconvenient thing two: the line is not where the pitch puts it

On the harder task:

| task | local 3B | cheap hosted | frontier |
|---|---|---|---|
| `extract` (1 step) | owns it | owns it | owns it |
| `rules` (3 dependent steps) | **falls over** | **falls over** | owns it |

The cheap hosted model fails the same task the laptop fails, and **fails it the
same way**: applies the first matching rule and stops, missing that a later rule
overrides it. So the split is not laptop-versus-cloud. It is model capability
against dependent reasoning steps, and where the model runs is a separate
question you answer afterwards on cost and privacy.

Which reframes the decision:

- If a task is simple enough for a cheap hosted model, it is simple enough to run
  local, and paying per request and exporting your data buys you nothing.
- If a task is deep enough to need the frontier model, running it on a 3B locally
  was never going to work, whatever your budget.

**Decide capability first. Decide location second.**

### One more thing worth knowing: "passes" is not binary

`gpt-4o` got the `rules` task right in 5 of 6 runs at temperature 0. The sixth
answered 4.00, with confident reasoning. Temperature 0 is not a determinism
guarantee once a request crosses a router that can pick a different backend.

If your acceptance criterion is "the frontier model handles it", measure how
often, not whether. A 1-in-6 failure rate is a different engineering problem
from a working feature, and it is invisible if you run the prompt once and
believe it.

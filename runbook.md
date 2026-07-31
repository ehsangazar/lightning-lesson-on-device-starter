# The runbook

Nine steps, every command written out. Copy them rather than admire them. The
point of this repo is that "try it" is a command, not an afternoon.

Measured on an **Apple M4, 32GB, Ollama 0.13.5, qwen2.5:3b (Q4_K_M), 2026-07-31**.
Your numbers will differ. That is the exercise: the rule at the end is only worth
anything against numbers you measured yourself.

---

## 1. Get a model on the machine

```bash
brew install ollama          # or https://ollama.com/download
ollama serve                 # leave running
ollama pull qwen2.5:3b
```

2.4GB on disk. Pin the tag. `qwen2.5` without `:3b` follows whatever you last
pulled, which is how a rehearsed demo becomes a different demo.

## 2. Confirm it is on the GPU, not the CPU

```bash
ollama ps
```

Look for `100% GPU` in the PROCESSOR column. On CPU you will see a third of the
throughput and conclude local models are hopeless, which would be a conclusion
about your configuration rather than about the model.

## 3. Get a baseline throughput number

```bash
ollama run qwen2.5:3b --verbose "Write one sentence about tides."
```

Read `eval rate`. On the M4 this is **~40 tokens/sec**. Write yours down; every
later judgement leans on it.

## 4. Install and run the scoped task

```bash
npm install
npm run bench
```

A support ticket in, five fields out, graded automatically. The local model gets
this right, every time, at temperature 0.

## 5. Find the cliff

```bash
npm run cliff
```

Same domain, same output format, similar length. The only thing that changes is
the number of **dependent reasoning steps**. The 3B model owns the first task and
falls over on the second, and it fails in a specific, repeatable way: it applies
the first matching rule and stops, missing that a later rule overrides it.

That failure is the whole lesson. It is not random, it is not fixed by a better
prompt, and it is not visible from the first task alone.

## 6. Push it further yourself

Edit `tasks/tasks.ts` and add a third task between the two in difficulty. Binary
search for the edge. Where it lands is a property of *your* task shape, not a
number you can read off a benchmark table.

## 7. Record a fallback before you rely on it

```bash
OPENAI_API_KEY=sk-... npm run record
DEMO_REPLAY=1 npm run cliff        # no network touched
```

Re-record whenever a prompt or a model tag changes, or replay will show an answer
to a question you are no longer asking.

## 8. Score a real task from your own backlog

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
npm run score -- --latency=low --privacy=low --volume=500 --steps=4
```

Four axes: latency sensitivity, privacy exposure, call volume, dependent steps.
The fourth is a veto. Three or more dependent steps sends it to the frontier
regardless of how much the other three want it local.

## 9. Decide, then measure anyway

The rule is not a substitute for measuring. It stops you building the wrong thing
for a week before you measure.

---

## What the numbers actually showed, including the inconvenient one

**Cost collapses.** Not "gets cheaper": it goes to zero, and stays zero at any
volume. That is the strongest argument for local and it does not depend on
hardware.

**Privacy collapses.** The ticket never leaves the machine. Nothing to negotiate
with a DPO, nothing in a sub-processor list, nothing to breach.

**Latency does not collapse, and on a laptop it usually goes the wrong way.**
A 3B model at ~40 tok/s on an M4 takes several seconds to produce a short JSON
object. A frontier call to a small hosted model answers comparably or faster,
because their hardware is better than your laptop by more than the round trip
costs you. Local wins on latency when the network is bad, absent, or the payload
is large, and not reliably otherwise.

Anyone who tells you local is faster full stop has either batched their workload,
run on a real GPU, or not measured. Measure step 3 on your own machine before you
put a latency claim in a design document.

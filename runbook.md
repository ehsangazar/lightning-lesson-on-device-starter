# The runbook

Nine steps, every command written out. Copy them rather than admire them. The
point of this repo is that "try it" is a command, not an afternoon.

All numbers below were measured on an **Apple M4 laptop, 32GB, Ollama 0.13.5,
`qwen2.5:3b`, cloud models via OpenRouter, on 2026-07-31**. Yours will be
different, and that is the exercise: the rule at the end is only worth anything
against numbers you measured yourself.

---

## 1. Get a model onto the machine

```bash
brew install ollama          # or https://ollama.com/download
ollama serve                 # leave this running
ollama pull qwen2.5:3b
```

**Restart `ollama serve` after any upgrade of Ollama.** An old running server
paired with a freshly upgraded model runner does not fail loudly, it hangs every
request forever. `pkill ollama && ollama serve` fixes it.

1.9GB on disk (about 3.4GB in memory once loaded). **Write the full name.** `qwen2.5` without the `:3b` uses whatever
you downloaded last, which is how a demo you practised becomes a different demo.

## 2. Check it's using the graphics chip, not the main processor

```bash
ollama ps
```

Look for `100% GPU` in the PROCESSOR column. On the main processor you get about
a third of the speed and decide small models are hopeless, which would be a
conclusion about your setup rather than about the model.

## 3. Get your own speed number

```bash
ollama run qwen2.5:3b --verbose "Write one sentence about tides."
```

Read `eval rate`. On this laptop it's about **40 words a second**. Write yours
down. Everything below leans on it.

## 4. Run the same job on all three models

```bash
npm install
cp .env.example .env         # then paste your OpenRouter key into it
npm run bench
```

A support email goes in, five facts come out, and code checks the answer. All
three get it right, every time.

## 5. Find where the small model breaks

```bash
npm run cliff
```

Same subject, same answer format, similar length. The only thing that changes is
**how many steps of thinking** the job needs.

## 6. Push it further yourself

Open `tasks/tasks.ts` and add a third job, harder than the first and easier than
the second. Then keep splitting the difference until you find the exact point it
breaks. Where that point falls depends on *your* job, and no benchmark table can
tell you where it is.

## 7. Save a backup before you need one

```bash
npm run record
DEMO_REPLAY=1 npm run cliff        # nothing gets called
```

Save fresh answers whenever you change a question or a model. Otherwise replay
will confidently answer a question you're no longer asking.

## 8. Score a real job from your own backlog

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
npm run score -- --latency=low --privacy=low --volume=500 --steps=4
npm run score -- --privacy=high --steps=5 --offline
```

Four things: does it need to be fast, is the data private, how many calls, and
how many steps of thinking. The last one beats the rest. `--offline` isn't
scored at all, because no score beats a server you can't reach. The third command
is the interesting one: it tells you the two things don't fit, and to break the
job up, instead of inventing an answer.

## 9. Decide, then measure anyway

The rule doesn't replace measuring. It stops you building the wrong thing for a
week before you measure.

---

## What the numbers showed, including the two awkward ones

Measured on the `extract` job:

| | small, your laptop | cheap, cloud | top model, cloud |
|---|---|---|---|
| model | `qwen2.5:3b` | `gpt-4o-mini` | `gpt-4o` |
| time per answer | 5.9 sec | 1.6 sec | 1.2 sec |
| words per second | 11.6 | 33.2 | 44.3 |
| cost of 1M calls | **$0** | $58 | $960 |
| data leaves your machine | **no** | yes | yes |

**Cost goes to zero.** Not "gets cheaper": it goes to nothing and stays at
nothing however many calls you make. That's the strongest argument for running it
yourself, and it doesn't depend on your hardware.

**Privacy is solved.** The email never leaves the machine. Nothing to negotiate
with your legal team, nothing on a list of third parties, nothing to leak.

### Awkward thing one: it isn't faster

On a laptop it's slower. The local model took **3.7x longer** than the cheap
cloud model on the same job. Their computers beat your laptop by more than the
trip over the internet costs you.

Local is faster when the internet is slow, missing, or you're sending a lot of
data. Not reliably otherwise. Anyone who says local is faster full stop has run
it on a proper GPU, sent many jobs at once, or never measured. Do step 3 before
you put a claim about speed in a design document.

### Awkward thing two: the line isn't where it's usually drawn

On the harder job:

| job | small, your laptop | cheap, cloud | top model, cloud |
|---|---|---|---|
| `extract` (1 step) | handles it | handles it | handles it |
| `rules` (3 steps) | **breaks** | **breaks** | handles it |

The cheap cloud model breaks on the same job the laptop breaks on, and it
**breaks it the same way**: uses the first rule that matches and stops, never
noticing that a later rule overrides it. So the split isn't laptop versus cloud.
It's how smart the model is against how many steps of thinking the job needs, and
where it runs is a separate question you answer afterwards on cost and privacy.

Which changes the decision:

- If a job is simple enough for a cheap cloud model, it's simple enough to run on
  your laptop, and paying per call and sending your data out buys you nothing.
- If a job is hard enough to need the top model, a small model on your laptop was
  never going to work, whatever your budget.

**Choose how smart first. Choose where it runs second.**

### One more thing worth knowing: "it passes" is not a yes or no

`gpt-4o` got the `rules` job right in 5 runs out of 6, on the setting that's
supposed to make it answer the same way every time. The sixth time it said 4.00,
and explained itself just as confidently. That setting stops being a promise once
your request goes through a service that can hand it to a different machine.

So if your test is "the top model handles it", measure **how often**, not
**whether**. Wrong 1 time in 6 is a completely different problem from a feature
that works, and you won't see it if you run it once and believe the answer.

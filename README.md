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

`cliff` needs an `OPENROUTER_API_KEY` for the two cloud models. Put it in a
`.env` file and every command picks it up on its own:

```bash
cp .env.example .env      # then paste your key into it
```

`.env` is gitignored, so it stays on your machine. Nothing to install for this:
Node reads the file itself. If you'd rather not use a file, `export
OPENROUTER_API_KEY=...` in your shell works exactly the same.

No key at all? Run `DEMO_REPLAY=1 npm run cliff` instead. That uses the answers
saved in the repo and calls nothing over the internet.

Read [runbook.md](./runbook.md) next. It's nine steps with every command written
out, plus the real numbers, including the one that didn't go the way this is
usually pitched.

## Walking someone through this repo, step by step

Use this if you're showing the repo to other people, in a talk, a team session or
a screen share. Nine steps. Each one says which file to open, what to say about
it, what to run, and what you should see. Timings are from an Apple M4 laptop.

Before you start: `ollama serve` must already be running, and you want one
throwaway call done first. A cold start took 28 seconds against about 4 warm,
which on screen reads as a hang.

```bash
ollama ps                       # must say 100% GPU
ollama run qwen2.5:3b "hello"   # warm it up, then ignore the answer
cat .env                        # your key should be in here already
```

One more check, and it is not paranoia. If Ollama has been upgraded since you
started `ollama serve`, the running server and the new model runner are different
versions and **every request hangs forever with no error**. Restart the server
after any upgrade:

```bash
pkill ollama && ollama serve
```

### Step 1. Open `src/config.ts` and explain the three models

Say: "Everything the demo prints comes out of this one file, so there's nowhere
for me to hide a number."

Point at three things:

- The three models: a small one on this laptop, a cheap one in the cloud, and
  the top one in the cloud. Most talks compare two. The third is what makes the
  result interesting.
- The full model name, `qwen2.5:3b`. Without the `:3b` it silently uses whatever
  you downloaded last.
- The prices, and the date they were last checked. Prices change, and an
  out-of-date price is just a wrong price.

Nothing to run.

### Step 2. Open `tasks/tasks.ts` and show the two jobs

Say: "Two jobs. The first is one step. The second is the same subject and the
same answer format, and needs one more step of thinking. That difference is the
whole experiment."

Scroll to the `check` function on each job and make the point that matters:
**code marks the answers, not me.** Nobody has to trust your judgement about
whether an output looked good.

Nothing to run.

### Step 3. Run the first job on all three models

```bash
npm run bench
```

Takes about 10 seconds. You'll see:

```
small, your laptop  PASS  all five fields correct
cheap, cloud        PASS  all five fields correct
top model, cloud    PASS  all five fields correct
```

Say: "All three get it right. So for this job, the expensive one buys you
nothing."

### Step 4. Read the numbers table out loud

It's printed just above the PASS lines. Stop for a few seconds and let people
photograph it. Then walk three rows:

- **cost of 1M calls**: nothing on the laptop, $58 cheap, $960 top. Nothing isn't
  "cheaper", it's still nothing at ten million calls.
- **data leaves your machine**: no, yes, yes. That's a whole category of
  conversation you never have to have.
- **time per answer**: and now slow down, because this is the awkward one.

### Step 5. Own the result that goes the wrong way

The laptop was about **3.7x slower** than the cheap cloud model. It's printed
under "So", in the same run.

Say it straight: their computers beat your laptop by more than the trip over the
internet costs you. Local is faster when the internet is slow, missing, or you're
sending a lot of data, and not reliably otherwise.

This is the step that buys you credibility for the rest. Don't skip it.

### Step 6. Set up the harder job before you run it

Show the five shipping rules in `tasks/tasks.ts`. Walk the trap without solving
it: rule 2 says orders over £50 ship free, rule 4 says offshore postcodes always
pay, and rule 4 comes later so rule 4 wins. The right answer is £12.00.

Ask the room to guess before you run it. It doubles the engagement.

### Step 7. Run it and let it break

```bash
npm run cliff
```

Takes about 26 seconds, because it runs both jobs on all three models. You'll
see:

```
small, your laptop  FAIL  said 0.00: used rule 2 and stopped, never noticed rule 4 beats it
cheap, cloud        FAIL  said 0.00: used rule 2 and stopped, never noticed rule 4 beats it
top model, cloud    PASS  12.00 is correct
```

It also prints what the small model actually said. Read it out. It's neat,
numbered, confident, and wrong. Then land the point: a model that broke loudly
would be fine, you'd catch it. This one hands back exactly the format your code
expects with the wrong number inside.

### Step 8. Show the grid at the end, which is the real finding

The same run prints:

```
                      small, your laptop    cheap, cloud          top model, cloud
pull out facts        handles it            handles it            handles it
apply the rules       breaks                breaks                handles it
```

Say: "I expected the middle column to pass. It doesn't, and it fails the same way
the laptop does. So the line isn't laptop versus cloud. It's how smart the model
is against how many steps of thinking the job needs."

Then the consequence people take back to work: if a cheap cloud model can do the
job, a laptop can do it too, and you're paying per call and sending your data out
for nothing.

### Step 9. Hand over the rule, as something they run

```bash
npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
npm run score -- --privacy=high --steps=5 --offline
```

The first says LOCAL and shows its reasons. The second is the interesting one: it
refuses to give a score and says the two requirements don't fit, so break the job
up. Say why: a rule that always gives you an answer is hiding something.

Finish by pointing at step 6 of [runbook.md](./runbook.md), which is the homework
that actually pays: add a third job between the two in difficulty and find the
exact point your own work breaks.

### If the wifi dies mid-demo

```bash
DEMO_REPLAY=1 npm run bench
DEMO_REPLAY=1 npm run cliff
```

Same output, from the answers saved in `recordings/`, with nothing called. Say
you're doing it and why. It's a better lesson than watching you debug.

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

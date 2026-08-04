// The takeaway, as something you run rather than something you remember.
//
//   npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
//
// Four questions, because these four are what actually change the answer: does
// it need to be fast, is the data private, how many calls a month, and how many
// steps of thinking it takes. The fourth is the one people leave out, and it is
// the one that decides whether the other three matter at all.

type Level = "low" | "medium" | "high";

interface Inputs {
  latency: Level;
  privacy: Level;
  volume: number;
  steps: number;
  offline: boolean;
}

const LEVEL_SCORE: Record<Level, number> = { low: 0, medium: 1, high: 2 };

function parse(argv: string[]): Inputs {
  const get = (k: string) => argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
  const level = (k: string, dflt: Level): Level => {
    const v = get(k) as Level | undefined;
    if (v && v in LEVEL_SCORE) return v;
    if (v) throw new Error(`--${k} must be low, medium or high (got "${v}")`);
    return dflt;
  };
  return {
    latency: level("latency", "medium"),
    privacy: level("privacy", "medium"),
    volume: Number(get("volume") ?? 1000),
    steps: Number(get("steps") ?? 1),
    offline: argv.includes("--offline"),
  };
}

export function score(i: Inputs): { local: number; verdict: string; why: string[] } {
  const why: string[] = [];
  let local = 0;

  local += LEVEL_SCORE[i.latency];
  if (i.latency !== "low") why.push(`needs to be fast (${i.latency}): you cannot hide a trip over the network`);

  local += LEVEL_SCORE[i.privacy] * 1.5;
  if (i.privacy === "high") why.push("private data: sending it off the machine IS the cost");

  if (i.volume >= 100_000) {
    local += 2;
    why.push(`${i.volume.toLocaleString()} calls: a fee per call adds up to real money here`);
  } else if (i.volume < 1000) {
    local -= 1;
    why.push(`${i.volume.toLocaleString()} calls: too few for cost to matter, go for the best answer`);
  }

  // This one beats the other three. Steps of thinking are where small models
  // break, and no amount of wanting to save money makes a model smarter.
  const tooDeep = i.steps >= 3;
  if (tooDeep) {
    local -= 5;
    why.push(`${i.steps} steps of thinking: past where a small model stays reliable, and this beats the rest`);
  } else if (i.steps === 2) {
    local -= 1.5;
    why.push("2 steps of thinking: borderline, measure it on your own data before trusting it");
  }

  // "No internet" is not one more thing to weigh, it is a hard rule. No score
  // beats "the server cannot be reached". Scoring it as +3 was wrong, and a
  // test caught it.
  if (i.offline) {
    why.push("must work with no internet: a cloud model cannot do this at any score");
    if (tooDeep) {
      return {
        local,
        verdict:
          "MUST RUN LOCAL, BUT IT IS TOO HARD. Break the job into one-step pieces, " +
          "or use a bigger model on the machine. Do not try to fix it with a cleverer prompt.",
        why,
      };
    }
    return { local, verdict: "LOCAL", why };
  }

  const verdict =
    local >= 3 ? "LOCAL" : local <= 0 ? "USE THE TOP MODEL" : "MEASURE IT, this one is genuinely close";

  return { local, verdict, why };
}

if (import.meta.filename === process.argv[1]) {
  const inputs = parse(process.argv.slice(2));
  const r = score(inputs);
  console.log(`\n${r.verdict}   (score ${r.local.toFixed(1)}; 3 or more = local, 0 or less = top model)\n`);
  for (const w of r.why) console.log(`  · ${w}`);
  console.log(
    "\nThis rule does not replace measuring. It stops you building the wrong thing\n" +
      "for a week before you measure.\n",
  );
}

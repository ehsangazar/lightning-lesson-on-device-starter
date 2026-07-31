// The takeaway, as something you run rather than something you remember.
//
//   npm run score -- --latency=high --privacy=high --volume=1000000 --steps=1
//
// Four axes, because those are the four that actually change the decision:
// latency sensitivity, privacy exposure, call volume, and dependent reasoning
// steps. The fourth is the one people leave out, and it is the one that decides
// whether the other three matter.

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
  if (i.latency !== "low") why.push(`latency ${i.latency}: a round trip you cannot amortise`);

  local += LEVEL_SCORE[i.privacy] * 1.5;
  if (i.privacy === "high") why.push("privacy high: data leaving the device is the whole cost");

  if (i.volume >= 100_000) {
    local += 2;
    why.push(`${i.volume.toLocaleString()} calls: per-request cost dominates at this volume`);
  } else if (i.volume < 1000) {
    local -= 1;
    why.push(`${i.volume.toLocaleString()} calls: too few for cost to matter, optimise for quality`);
  }

  // The veto. Dependent reasoning steps are where small models fall off, and no
  // amount of latency or cost pressure buys that capability back.
  const tooDeep = i.steps >= 3;
  if (tooDeep) {
    local -= 5;
    why.push(`${i.steps} dependent steps: past where a 3B model stays reliable, and this outranks the rest`);
  } else if (i.steps === 2) {
    local -= 1.5;
    why.push("2 dependent steps: borderline, measure it on your own data before trusting it");
  }

  // Offline is not a weight, it is a constraint. No score beats "the API is
  // unreachable". Scoring it as +3 was wrong and a test caught it.
  if (i.offline) {
    why.push("must work offline: a hosted API cannot satisfy this at any score");
    if (tooDeep) {
      return {
        local,
        verdict:
          "LOCAL REQUIRED, BUT TOO DEEP. Decompose the task into single-step pieces, " +
          "or ship a bigger local model. Do not paper over it with a better prompt.",
        why,
      };
    }
    return { local, verdict: "LOCAL", why };
  }

  const verdict =
    local >= 3 ? "LOCAL" : local <= 0 ? "FRONTIER" : "MEASURE IT, this one is genuinely close";

  return { local, verdict, why };
}

if (import.meta.filename === process.argv[1]) {
  const inputs = parse(process.argv.slice(2));
  const r = score(inputs);
  console.log(`\n${r.verdict}   (score ${r.local.toFixed(1)}; >=3 local, <=0 frontier)\n`);
  for (const w of r.why) console.log(`  · ${w}`);
  console.log(
    "\nThe rule is not a substitute for measuring. It is a way of not building the\n" +
      "wrong thing for a week before you measure.\n",
  );
}

// NHR - Nahid Hasan Rayan
// checkin.ts: optional self-ratings before and after a round; the golfer's own words about one day, never a diagnosis, and never used during play

// NHR: what may be rated, 1 to 5; each can be skipped
export const FEELINGS = ["focus", "confidence", "stress", "tiredness"] as const;
// NHR: feeling type
export type Feeling = (typeof FEELINGS)[number];
// NHR: the ends of each scale in plain words, so 1 and 5 mean the same to everyone
export const ENDS: Record<Feeling, [string, string]> = { focus: ["Scattered", "Sharp"], confidence: ["Doubtful", "Sure"], stress: ["Calm", "Tense"], tiredness: ["Fresh", "Worn out"] };

// NHR: one check-in; round is empty until a round ends after it
export interface CheckIn {
  id: string;
  ts: number;
  when: "before" | "after";
  round: string | null;
  ratings: Partial<Record<Feeling, number>>;
}
// NHR: checkins kept
export const CHECKINS_KEPT = 200;

// NHR: a check-in with nothing rated is a skip, so there is nothing to keep
export const isEmpty = (c: Pick<CheckIn, "ratings">): boolean => !Object.values(c.ratings).some((x) => x != null);

// NHR: a check-in made before play belongs to the round that ends within a day of it
export function attach(list: CheckIn[], round: string, ended: number): CheckIn[] {
  const last = [...list].reverse().find((c) => c.when === "before" && !c.round && ended - c.ts >= 0 && ended - c.ts < 86_400_000);
  return last ? list.map((c) => (c === last ? { ...c, round } : c)) : list;
}

// NHR: rounds with a rating before anything is said about a pattern (proposal)
export const PATTERN_AT = 10;
// NHR: a link weaker than this is not mentioned (proposal)
export const LINK_AT = 0.5;

const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
// NHR: how two lists move together, from -1 to 1; null when one of them never changes
export function link(x: number[], y: number[]): number | null {
  const a = mean(x), b = mean(y);
  const xx = x.reduce((s, v) => s + (v - a) ** 2, 0), yy = y.reduce((s, v) => s + (v - b) ** 2, 0);
  return xx && yy ? x.reduce((s, v, i) => s + (v - a) * (y[i]! - b), 0) / Math.sqrt(xx * yy) : null;
}

const pairs = (list: CheckIn[], gross: Map<string, number>, f: Feeling) =>
  list.filter((c) => c.when === "before" && c.round && c.ratings[f] != null && gross.has(c.round)).sort((a, b) => a.ts - b.ts).map((c) => ({ x: c.ratings[f]!, y: gross.get(c.round!)! }));

// NHR: what the ratings show so far; always how many rounds, always a pattern and not a cause
export function patterns(list: CheckIn[], gross: Map<string, number>): string[] {
  const best = Math.max(0, ...FEELINGS.map((f) => pairs(list, gross, f).length));
  if (best < PATTERN_AT) return [`Not enough data yet: ${best} of ${PATTERN_AT} rounds with a check-in before play and a full score.`];
  const out = FEELINGS.flatMap((f) => {
    const p = pairs(list, gross, f);
    const r = p.length >= PATTERN_AT ? link(p.map((q) => q.x), p.map((q) => q.y)) : null;
    return r != null && Math.abs(r) >= LINK_AT ? [`Your scores tended to be ${r < 0 ? "lower" : "higher"} on days you rated ${f} higher, over ${p.length} rounds. A pattern, not proof that one causes the other.`] : [];
  });
  return out.length ? out : [`No clear pattern in ${best} rounds. That is a normal result.`];
}

// NHR: would the ratings make the score estimate better: each round is guessed from the ones before it only, with and without the rating
export function trial(list: CheckIn[], gross: Map<string, number>, f: Feeling): { rounds: number; without: number; with: number } | null {
  const p = pairs(list, gross, f);
  if (p.length < PATTERN_AT + 2) return null;
  let a = 0, b = 0, n = 0;
  for (let i = PATTERN_AT / 2; i < p.length; i++) {
    const seen = p.slice(0, i), now = p[i]!;
    const mx = mean(seen.map((q) => q.x)), my = mean(seen.map((q) => q.y));
    const xx = seen.reduce((s, q) => s + (q.x - mx) ** 2, 0);
    // NHR: a line fitted to few points is pulled towards flat, so it cannot swing wildly
    const slope = seen.reduce((s, q) => s + (q.x - mx) * (q.y - my), 0) / (xx + 2);
    a += Math.abs(now.y - my);
    b += Math.abs(now.y - (my + slope * (now.x - mx)));
    n++;
  }
  return { rounds: n, without: a / n, with: b / n };
}

// NHR: one small thing to practise, from the latest rating; general advice, the same for everyone
export function idea(c: CheckIn | undefined): string | null {
  if (!c) return null;
  const r = c.ratings;
  if ((r.stress ?? 0) >= 4) return "You rated stress high. Next practice, try a reset between shots: one slow breath out, then name your target.";
  if ((r.confidence ?? 5) <= 2) return "You rated confidence low. Next practice, start with ten short putts you can make, then move back.";
  if ((r.focus ?? 5) <= 2) return "You rated focus low. Next practice, hit fewer balls and pick a new target for each one.";
  if ((r.tiredness ?? 0) >= 4) return "You rated tiredness high. Keep the next practice short: twenty minutes of putting and chipping.";
  return null;
}

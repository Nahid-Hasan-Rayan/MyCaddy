// NHR - Nahid Hasan Rayan
// layout.ts: course pack from a hole-tagged layout GeoJSON plus a scorecard CSV

import { CoursePack } from "../../contracts/src";
import type { LatLng } from "../../engine/src/hazards";
import { toMeters } from "../../engine/src/hazards";

type Pos = number[];
// NHR: layout feature type
export interface LayoutFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: { type: "Polygon"; coordinates: Pos[][] } | { type: "LineString"; coordinates: Pos[] } | { type: string; coordinates: unknown };
}
// NHR: score row type
export interface ScoreRow {
  hole: number;
  par: number;
  strokeIndex: number;
  lengths: Record<string, number>;
  waterSeen?: boolean;
}
// NHR: tee set type
export interface TeeSet {
  name: string;
  rating: number;
  slope: number;
}
// NHR: layout options type
export interface LayoutOptions {
  id: string;
  name: string;
  version?: number;
  teeSets?: TeeSet[];
  attribution?: string;
  waterReach?: number;
  ditchHalfWidth?: number;
}
// NHR: layout report type
export interface LayoutReport {
  holes: number;
  greens: number;
  bunkers: number;
  water: number;
  checks: number;
  mapShort: number[];
  waterMismatch: number[];
}

const MAX_POLY = 200;
const ll = (p: Pos): LatLng => ({ lat: p[1]!, lng: p[0]! });
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
const tidy = (p: LatLng): LatLng => ({ lat: r6(p.lat), lng: r6(p.lng) });

// NHR: read the scorecard; columns hole, par, stroke_index, then <tee>_m lengths
export function parseScorecard(csv: string): ScoreRow[] {
  const [head, ...rows] = csv.trim().split(/\r?\n/).map((l) => l.split(",").map((c) => c.trim()));
  if (!head || rows.length === 0) throw new Error("empty scorecard");
  const col = (n: string) => {
    const i = head.indexOf(n);
    if (i < 0) throw new Error(`scorecard missing column ${n}`);
    return i;
  };
  const tees = head.filter((h) => h.endsWith("_m"));
  return rows.map((r) => {
    const num = (i: number) => {
      const v = Number(r[i]);
      if (!Number.isFinite(v)) throw new Error(`bad number in scorecard row ${r.join(",")}`);
      return v;
    };
    const w = head.indexOf("water_seen");
    const seen = w >= 0 ? (r[w] ?? "").toLowerCase() : "";
    return { hole: num(col("hole")), par: num(col("par")), strokeIndex: num(col("stroke_index")), lengths: Object.fromEntries(tees.map((t) => [t.slice(0, -2), num(col(t))])), ...(w >= 0 ? { waterSeen: seen === "yes" } : {}) };
  });
}

// NHR: Douglas-Peucker in local metres, keeps a ring under the contract cap
export function simplify(ring: LatLng[], max = MAX_POLY): LatLng[] {
  if (ring.length <= max) return ring;
  const o = ring[0]!;
  const xy = ring.map((p) => toMeters(o, p));
  let tol = 0.5;
  for (;;) {
    const keep = new Array<boolean>(ring.length).fill(false);
    keep[0] = keep[ring.length - 1] = true;
    const stack: [number, number][] = [[0, ring.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop()!;
      const A = xy[a]!;
      const B = xy[b]!;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const L = Math.hypot(dx, dy) || 1;
      let worst = -1;
      let wd = 0;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs(dy * (xy[i]!.x - A.x) - dx * (xy[i]!.y - A.y)) / L;
        if (d > wd) (wd = d), (worst = i);
      }
      if (worst >= 0 && wd > tol) {
        keep[worst] = true;
        stack.push([a, worst], [worst, b]);
      }
    }
    const out = ring.filter((_, i) => keep[i]);
    if (out.length <= max) return out;
    tol *= 1.6;
  }
}

// NHR: a ditch centre line becomes a thin polygon; its width is an assumption, reported as such
export function buffer(line: LatLng[], half: number): LatLng[] {
  const o = line[0]!;
  const xy = line.map((p) => toMeters(o, p));
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  xy.forEach((p, i) => {
    const a = xy[Math.max(0, i - 1)]!;
    const b = xy[Math.min(xy.length - 1, i + 1)]!;
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / L) * half;
    const ny = ((b.x - a.x) / L) * half;
    left.push({ x: p.x + nx, y: p.y + ny });
    right.push({ x: p.x - nx, y: p.y - ny });
  });
  const k = 180 / Math.PI / 6371000;
  return [...left, ...right.reverse()].map((m) => ({ lat: o.lat + m.y * k, lng: o.lng + (m.x * k) / Math.cos((o.lat * Math.PI) / 180) }));
}

function segDist(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

// NHR: closest approach of a shape to a hole's centre line, in metres
export function nearLine(shape: LatLng[], line: LatLng[]): number {
  const o = line[0]!;
  const L = line.map((p) => toMeters(o, p));
  let best = Infinity;
  for (const p of shape) {
    const q = toMeters(o, p);
    for (let i = 1; i < L.length; i++) best = Math.min(best, segDist(q, L[i - 1]!, L[i]!));
  }
  return best;
}

const lengthOf = (line: LatLng[]) => {
  const o = line[0]!;
  const m = line.map((p) => toMeters(o, p));
  return m.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - m[i]!.x, p.y - m[i]!.y), 0);
};

// NHR: build and validate the pack; holes, greens and bunkers come from the hole tags
export function buildFromLayout(features: LayoutFeature[], card: ScoreRow[], opt: LayoutOptions): { pack: CoursePack; report: LayoutReport } {
  const reach = opt.waterReach ?? 45;
  const half = opt.ditchHalfWidth ?? 3;
  const kind = (f: LayoutFeature) => String(f.properties["feature"] ?? "");
  const holeOf = (f: LayoutFeature) => Number(f.properties["hole"]);
  const ringOf = (f: LayoutFeature): LatLng[] => {
    const c = (f.geometry as { coordinates: Pos[][] }).coordinates[0] ?? [];
    const pts = c.map(ll);
    const a = pts[0];
    const b = pts[pts.length - 1];
    return a && b && a.lat === b.lat && a.lng === b.lng ? pts.slice(0, -1) : pts;
  };
  const lineOf = (f: LayoutFeature) => (f.geometry as { coordinates: Pos[] }).coordinates.map(ll);
  const lines = new Map<number, LatLng[]>();
  for (const f of features) if (kind(f) === "centre_line" && f.geometry.type === "LineString") lines.set(holeOf(f), lineOf(f));
  const water: { id: string; poly: LatLng[] }[] = [];
  let wn = 0;
  for (const f of features) {
    if (kind(f) !== "water") continue;
    if (f.geometry.type === "Polygon") water.push({ id: `w${++wn}`, poly: simplify(ringOf(f)) });
    else if (f.geometry.type === "LineString") water.push({ id: String(f.properties["id"] ?? `d${++wn}`).toLowerCase().slice(0, 24), poly: simplify(buffer(lineOf(f), half)) });
  }
  const report: LayoutReport = { holes: 0, greens: 0, bunkers: 0, water: 0, checks: 0, mapShort: [], waterMismatch: [] };
  const holes = card
    .slice()
    .sort((a, b) => a.hole - b.hole)
    .map((row) => {
      const n = row.hole;
      const line = lines.get(n);
      const mine = features.filter((f) => holeOf(f) === n && f.geometry.type === "Polygon");
      const greens = mine.filter((f) => kind(f) === "green").map(ringOf);
      const green = greens.sort((a, b) => b.length - a.length)[0] ?? [];
      const tees = mine.filter((f) => kind(f) === "tee").map(ringOf);
      const checks: string[] = [];
      const hazards: CoursePack["holes"][number]["hazards"] = [];
      mine
        .filter((f) => kind(f) === "bunker")
        .forEach((f, i) => {
          const note = String(f.properties["hole_assignment"] ?? "");
          if (note.includes("check")) checks.push(`bunker b${i + 1}: ${note}`);
          hazards.push({ id: `h${n}-b${i + 1}`, type: "bunker", polygon: simplify(ringOf(f)).map(tidy) });
        });
      if (line) for (const w of water) if (nearLine(w.poly, line) <= reach) hazards.push({ id: `h${n}-${w.id}`, type: "water", polygon: w.poly.map(tidy) });
      report.holes++;
      if (green.length >= 3) report.greens++;
      report.bunkers += hazards.filter((h) => h.type === "bunker").length;
      report.water += hazards.filter((h) => h.type === "water").length;
      const hasWater = hazards.some((h) => h.type === "water");
      if (row.waterSeen !== undefined && row.waterSeen !== hasWater) {
        report.waterMismatch.push(n);
        checks.push(row.waterSeen ? "scorecard shows water but none is mapped near this hole" : "water is mapped near this hole but the scorecard shows none");
      }
      const longest = Math.max(...Object.values(row.lengths));
      const shortest = Math.min(...Object.values(row.lengths));
      if (line && lengthOf(line) < shortest - 40 && longest > 0) {
        report.mapShort.push(n);
        checks.push(`mapped centre line ${Math.round(lengthOf(line))} m is shorter than every scorecard length; tee is probably a forward tee`);
      }
      report.checks += checks.length;
      const tee = tees[0] ? tees[0] : null;
      const teeCentre = tee ? { lat: tee.reduce((a, p) => a + p.lat, 0) / tee.length, lng: tee.reduce((a, p) => a + p.lng, 0) / tee.length } : line?.[0];
      return {
        n,
        par: row.par,
        strokeIndex: row.strokeIndex,
        lengths: row.lengths,
        green: green.map(tidy),
        ...(teeCentre ? { tee: tidy(teeCentre) } : {}),
        ...(line ? { line: simplify(line, 60).map(tidy) } : {}),
        hazards: hazards.slice(0, 40),
        source: green.length >= 3 ? ("community" as const) : ("missing" as const),
        ...(checks.length ? { checks: checks.slice(0, 10) } : {}),
      };
    });
  const pack = CoursePack.parse({ id: opt.id, name: opt.name, version: opt.version ?? 1, simulatedHazards: false, holes, ...(opt.teeSets ? { teeSets: opt.teeSets } : {}), ...(opt.attribution ? { attribution: opt.attribution } : {}) });
  return { pack, report };
}

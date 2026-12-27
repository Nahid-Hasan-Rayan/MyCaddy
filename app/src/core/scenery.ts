// NHR - Nahid Hasan Rayan
// scenery.ts: where the drawn trees stand and how colours are mixed, so the map looks like a course and never hides or invents a hazard

interface Spot {
  x: number;
  y: number;
}
// NHR: one drawn tree: its place in metres and how wide its crown is
export interface Tree extends Spot {
  r: number;
}

// NHR: trees keep this far from the centre line, and from water, sand and greens, in metres. They are decoration: the course map has no trees in it
export const TREE_CLEAR_M = 44;
const EDGE_M = 9;

const gap = (p: Spot, a: Spot, b: Spot): number => {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};
const inside = (p: Spot, poly: Spot[]): boolean => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
};
// NHR: metres from a place to the nearest edge of a shape, 0 inside it
const away = (p: Spot, poly: Spot[]): number => (poly.length < 3 ? Infinity : inside(p, poly) ? 0 : Math.min(...poly.map((a, i) => gap(p, a, poly[(i + 1) % poly.length]!))));

// NHR: the same trees every time for the same hole: a loose grid, pushed about a little, with everything too near to play left out
export function treesFor(line: Spot[], keep: Spot[][], box: { x0: number; x1: number; y0: number; y1: number }): Tree[] {
  if (line.length < 2) return [];
  const out: Tree[] = [];
  // NHR: only shapes whose surroundings hold the tree are looked at closely
  const near = keep.filter((k) => k.length > 2).map((poly) => ({ poly, x0: Math.min(...poly.map((q) => q.x)) - 20, x1: Math.max(...poly.map((q) => q.x)) + 20, y0: Math.min(...poly.map((q) => q.y)) - 20, y1: Math.max(...poly.map((q) => q.y)) + 20 }));
  const step = 19;
  for (let i = 0, y = box.y0; y < box.y1; y += step, i++) {
    for (let j = 0, x = box.x0 + (i % 2 ? step / 2 : 0); x < box.x1; x += step, j++) {
      const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, k = n - Math.floor(n), m = (k * 97.3) % 1;
      if (k < 0.46) continue;
      const t = { x: x + (k - 0.5) * 12, y: y + (m - 0.5) * 12, r: 5 + m * 4.5 };
      if (Math.min(...line.slice(1).map((b, q) => gap(t, line[q]!, b))) < TREE_CLEAR_M + t.r) continue;
      if (near.some(({ poly, x0, x1, y0, y1 }) => t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1 && away(t, poly) < EDGE_M + t.r)) continue;
      out.push(t);
    }
  }
  return out;
}

// NHR: a colour between two others; 0 is the first, 1 the second
export function mix(a: string, b: string, t: number): string {
  const part = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

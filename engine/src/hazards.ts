// NHR - Nahid Hasan Rayan
// hazards.ts: hazard risk maths (R3) and shot-line geometry
export interface LatLng {
  lat: number;
  lng: number;
}
// NHR: hazard type type
export type HazardType = "water" | "bunker" | "ob";
// NHR: source type
export type Source = "surveyed" | "community" | "virtual" | "missing";
// NHR: hazard type
export interface Hazard {
  id: string;
  type: HazardType;
  polygon: LatLng[];
}
// NHR: club spread type
export interface ClubSpread {
  mean: number;
  sd: number;
  across?: number;
}
// NHR: band type
export type Band = "low" | "tight" | "high";

// NHR: geometry error
export const GEOMETRY_ERROR: Record<Source, number> = {
  surveyed: 3,
  community: 8,
  virtual: 0,
  missing: 0,
};

const EARTH_R = 6371000;

// NHR: radius68 to sigma
export const RADIUS68_TO_SIGMA = 1 / Math.sqrt(-2 * Math.log(1 - 0.68));

// NHR: gps sigma from radius68
export function gpsSigmaFromRadius68(radius: number): number {
  return radius * RADIUS68_TO_SIGMA;
}

function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))
    );
  return x >= 0 ? r : 2 - r;
}

// NHR: phi
export function phi(x: number): number {
  return 0.5 * erfc(-x / Math.SQRT2);
}

// NHR: sigma
export function sigma(sd: number, gpsAccuracy: number, geometryError: number): number {
  return Math.sqrt(sd * sd + gpsAccuracy * gpsAccuracy + geometryError * geometryError);
}

// NHR: p short
export function pShort(d: number, mu: number, s: number): number {
  return phi((d - mu) / s);
}

// NHR: p hazard
export function pHazard(near: number, far: number, mu: number, s: number): number {
  return phi((far - mu) / s) - phi((near - mu) / s);
}

// NHR: band
export function band(p: number): Band {
  if (p < 0.1) return "low";
  if (p <= 0.3) return "tight";
  return "high";
}

interface XY {
  x: number;
  y: number;
}

// NHR: to meters
export function toMeters(origin: LatLng, p: LatLng): XY {
  const k = Math.PI / 180;
  const x = (p.lng - origin.lng) * k * EARTH_R * Math.cos(origin.lat * k);
  const y = (p.lat - origin.lat) * k * EARTH_R;
  return { x, y };
}

// NHR: haversine
export function haversine(a: LatLng, b: LatLng): number {
  const k = Math.PI / 180;
  const dLat = (b.lat - a.lat) * k;
  const dLng = (b.lng - a.lng) * k;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const cross = (a: XY, b: XY) => a.x * b.y - a.y * b.x;

function inside(pt: XY, poly: XY[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

// NHR: ray hits
export function rayHits(player: LatLng, aim: LatLng, polygon: LatLng[]): { near: number; far: number } | null {
  if (polygon.length < 3) return null;
  const a = toMeters(player, aim);
  const len = Math.hypot(a.x, a.y);
  if (len === 0) return null;
  const u = { x: a.x / len, y: a.y / len };
  const poly = polygon.map((p) => toMeters(player, p));
  const ts: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i]!;
    const p2 = poly[(i + 1) % poly.length]!;
    const s = { x: p2.x - p1.x, y: p2.y - p1.y };
    const denom = cross(u, s);
    if (Math.abs(denom) < 1e-12) continue;
    const t = cross(p1, s) / denom;
    const w = cross(p1, u) / denom;
    if (t >= 0 && w >= 0 && w <= 1) ts.push(t);
  }
  const within = inside({ x: 0, y: 0 }, poly);
  if (ts.length === 0) return within ? { near: 0, far: 0 } : null;
  return { near: within ? 0 : Math.min(...ts), far: Math.max(...ts) };
}

// NHR: from meters
export function fromMeters(origin: LatLng, east: number, north: number): LatLng {
  const k = Math.PI / 180;
  return { lat: origin.lat + north / EARTH_R / k, lng: origin.lng + east / (EARTH_R * Math.cos(origin.lat * k)) / k };
}

// NHR: frame type
export interface Frame {
  u: number;
  v: number;
}

// NHR: to frame
export function toFrame(player: LatLng, aim: LatLng, polygon: LatLng[]): Frame[] {
  const a = toMeters(player, aim);
  const len = Math.hypot(a.x, a.y) || 1;
  const ux = a.x / len;
  const uy = a.y / len;
  return polygon.map((p) => {
    const m = toMeters(player, p);
    return { u: m.x * ux + m.y * uy, v: m.x * uy - m.y * ux };
  });
}

// NHR: three-point Gauss-Legendre places and weights on -1 to 1
const GX = [-Math.sqrt(0.6), 0, Math.sqrt(0.6)];
const GW = [5 / 9, 8 / 9, 5 / 9];
const ROOT_2PI = Math.sqrt(2 * Math.PI);

// NHR: the chance that a ball lands inside the shape. Instead of testing thousands of squares, it walks once round the
// outline (Green's theorem): the area under each edge, weighted by the bell curves of length and direction, added with its sign.
// Exact for any simple shape, and quick enough to run at every GPS fix on a phone
export function pHazard2D(poly: Frame[], mean: number, sdAlong: number, sdAcross: number): number {
  const n = poly.length;
  if (n < 3) return 0;
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const q of poly) {
    if (q.u < u0) u0 = q.u;
    if (q.u > u1) u1 = q.u;
    if (q.v < v0) v0 = q.v;
    if (q.v > v1) v1 = q.v;
  }
  if (u0 > mean + 5 * sdAlong || u1 < mean - 5 * sdAlong || v0 > 5 * sdAcross || v1 < -5 * sdAcross) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % n]!;
    const xa = (p.u - mean) / sdAlong;
    const xb = (q.u - mean) / sdAlong;
    const dx = xb - xa;
    if (dx === 0 || (xa > 5 && xb > 5) || (xa < -5 && xb < -5)) continue;
    const ya = p.v / sdAcross;
    const dy = q.v / sdAcross - ya;
    // NHR: long edges are cut into steps of half a spread, where the curve is close to straight
    const cuts = Math.max(1, Math.ceil(2 * Math.max(Math.abs(dx), Math.abs(dy))));
    const half = 0.5 / cuts;
    let sum = 0;
    for (let k = 0; k < cuts; k++) {
      const mid = (2 * k + 1) * half;
      for (let g = 0; g < 3; g++) {
        const t = mid + half * GX[g]!;
        const x = xa + dx * t;
        if (x > 5 || x < -5) continue;
        sum += GW[g]! * Math.exp(-0.5 * x * x) * phi(ya + dy * t);
      }
    }
    total += (sum * half * dx) / ROOT_2PI;
  }
  return Math.min(1, Math.abs(total));
}

// NHR: assess input type
export interface AssessInput {
  player: LatLng;
  aim: LatLng;
  club: ClubSpread;
  gpsAccuracy: number;
  source: Source;
  hazards: Hazard[];
}

// NHR: hazard result type
export interface HazardResult {
  hazard: Hazard;
  near: number;
  far: number;
  p: number;
  pDepth: number;
  band: Band;
  pShortOfNear: number;
}

// NHR: assess hazards
export function assessHazards(input: AssessInput): HazardResult[] {
  if (input.source === "missing") return [];
  const g = GEOMETRY_ERROR[input.source];
  const sAlong = Math.max(sigma(input.club.sd, input.gpsAccuracy, g), 0.5);
  const sAcross = Math.max(sigma(input.club.across ?? input.club.sd, input.gpsAccuracy, g), 0.5);
  const out: HazardResult[] = [];
  for (const hazard of input.hazards) {
    const hit = rayHits(input.player, input.aim, hazard.polygon);
    const frame = toFrame(input.player, input.aim, hazard.polygon);
    const p = pHazard2D(frame, input.club.mean, sAlong, sAcross);
    if (!hit && p < 0.001) continue;
    const near = hit ? hit.near : Math.max(0, Math.min(...frame.map((q) => q.u)));
    const far = hit ? hit.far : Math.max(0, Math.max(...frame.map((q) => q.u)));
    out.push({ hazard, near, far, p, pDepth: pHazard(near, far, input.club.mean, sAlong), band: band(p), pShortOfNear: pShort(near, input.club.mean, sAlong) });
  }
  return out.sort((x, y) => y.p - x.p);
}

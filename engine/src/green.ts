// NHR - Nahid Hasan Rayan
// green.ts: front, middle and back distance to a green polygon
import { fromMeters, haversine, rayHits, toMeters, type LatLng } from "./hazards";

// NHR: green distances type
export interface GreenDistances {
  front: number;
  middle: number;
  back: number;
}

// NHR: area centroid of the green; vertex averages drift toward densely drawn edges
export function centroidOf(polygon: LatLng[]): LatLng {
  const n = polygon.length;
  const mean = { lat: polygon.reduce((a, p) => a + p.lat, 0) / n, lng: polygon.reduce((a, p) => a + p.lng, 0) / n };
  if (n < 3) return mean;
  const pts = polygon.map((p) => toMeters(mean, p));
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    const c = a.x * b.y - b.x * a.y;
    area += c;
    cx += (a.x + b.x) * c;
    cy += (a.y + b.y) * c;
  }
  if (Math.abs(area) < 1e-6) return mean;
  return fromMeters(mean, cx / (3 * area), cy / (3 * area));
}

// NHR: distances along the line to the green centre; at the centre itself the back is the farthest edge
export function greenDistances(player: LatLng, green: LatLng[]): GreenDistances | null {
  if (green.length < 3) return null;
  const centre = centroidOf(green);
  const hit = rayHits(player, centre, green);
  const middle = haversine(player, centre);
  if (middle < 1) return { front: 0, middle, back: Math.max(...green.map((p) => haversine(player, p))) };
  if (!hit) return { front: middle, middle, back: middle };
  return { front: hit.near, middle, back: hit.far };
}

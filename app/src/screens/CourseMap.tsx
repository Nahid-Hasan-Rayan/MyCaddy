// NHR - Nahid Hasan Rayan
// CourseMap.tsx: all eighteen holes drawn from the course pack, turned to fill the width
import React, { memo, useMemo, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as Label } from "react-native-svg";
import { centroidOf, toMeters, type LatLng } from "../engine";
import type { Pack } from "../core/course";
import { sameWay } from "../core/shape";
import { mix } from "../core/scenery";
import { useLook } from "../ui/kit";

interface Pt {
  x: number;
  y: number;
}

// NHR: finding the widest turn of the course takes a moment, so it is worked out once
const turned = new WeakMap<Pack, ReturnType<typeof turnedMap>>();
function turnedMap(pack: Pack) {
  const o = centroidOf(pack.holes[0]!.green);
  const flat = (a: LatLng[]) => a.map((q) => toMeters(o, q));
  const holes = pack.holes.map((h) => ({ n: h.n, line: flat(h.line ?? []), green: flat(h.green), water: h.hazards.filter((z) => z.type === "water").map((z) => flat(z.polygon)) }));
  const pts = holes.flatMap((h) => [...h.line, ...h.green]);
  let best = { a: 0, ratio: 0 };
  for (let d = 0; d < 180; d += 5) {
    const a = (d * Math.PI) / 180;
    const xs = pts.map((q) => q.x * Math.cos(a) - q.y * Math.sin(a));
    const ys = pts.map((q) => q.x * Math.sin(a) + q.y * Math.cos(a));
    const ratio = (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys));
    if (ratio > best.ratio) best = { a, ratio };
  }
  const turn = (q: Pt): Pt => ({ x: q.x * Math.cos(best.a) - q.y * Math.sin(best.a), y: q.x * Math.sin(best.a) + q.y * Math.cos(best.a) });
  const t = pts.map(turn);
  return { holes: holes.map((h) => ({ n: h.n, line: h.line.map(turn), green: h.green.map(turn), water: h.water.map((z) => z.map(turn)) })), x0: Math.min(...t.map((q) => q.x)), x1: Math.max(...t.map((q) => q.x)), y0: Math.min(...t.map((q) => q.y)), y1: Math.max(...t.map((q) => q.y)) };
}

// NHR: paint is the theme's ground colour: a map on a page that was hidden while the theme changed is drawn again at once.
// NHR: course map component; decorative, so screen readers get one short label
export const CourseMap = memo(function CourseMap({ pack, height: tall = 250, highlight, foot = 0 }: { pack: Pack; height?: number; highlight?: number[]; foot?: number; paint?: string }) {
  const { p } = useLook();
  const [w, setW] = useState(360);
  const g = useMemo(() => {
    const kept = turned.get(pack);
    if (kept) return kept;
    const made = turnedMap(pack);
    turned.set(pack, made);
    return made;
  }, [pack]);
  // NHR: foot is the part a panel lies over, so no hole is drawn there
  const height = tall - foot;
  const pad = 15;
  const s = Math.min((w - 2 * pad) / (g.x1 - g.x0), (height - 2 * pad) / (g.y1 - g.y0));
  const X = (x: number) => w / 2 + (x - (g.x0 + g.x1) / 2) * s;
  const Y = (y: number) => height / 2 - (y - (g.y0 + g.y1) / 2) * s;
  const run = (a: Pt[]) => (a.length ? `M${a.map((q) => `${X(q.x).toFixed(1)} ${Y(q.y).toFixed(1)}`).join("L")}` : "");
  type Hole = (typeof g.holes)[number];
  const lines = (l: Hole[]) => l.map((h) => run(h.line)).join("");
  const area = (l: Pt[][]) => l.map(sameWay).map((a) => (a.length ? `${run(a)}Z` : "")).join("");
  const spots = (l: Hole[]) => l.map((h) => (h.line[0] ? `M${(X(h.line[0].x) - 7.5).toFixed(1)} ${Y(h.line[0].y).toFixed(1)}a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0` : "")).join("");
  const on = g.holes.filter((h) => !highlight || highlight.includes(h.n));
  const off = g.holes.filter((h) => !on.includes(h));
  // NHR: a wood between the holes: decoration, the same every time, never on a hole
  const wood = useMemo(() => {
    const line = g.holes.flatMap((h) => h.line.slice(1).map((b, i) => [h.line[i]!, b] as const)), wet = g.holes.flatMap((h) => h.water.flat()), out: { x: number; y: number; r: number }[] = [];
    const left = g.x0 - (X(g.x0) + 4) / s, right = g.x1 + (w - X(g.x1) + 4) / s, low = g.y0 - (height - Y(g.y0) + 4) / s, high = g.y1 + (Y(g.y1) + 4) / s, step = 19 / s;
    for (let y = low, i = 0; y < high; y += step, i++) for (let x = left, j = 0; x < right; x += step, j++) {
      const n = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, k = n - Math.floor(n), m = (k * 71.7) % 1;
      if (k < 0.5) continue;
      const t = { x: x + (k - 0.5) * step, y: y + (m - 0.5) * step, r: 3.6 + m * 3 };
      const near = Math.min(...line.map(([a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.y - a.y) * dy) / l)); return Math.hypot(t.x - a.x - u * dx, t.y - a.y - u * dy); }));
      if (near * s < 13 + t.r || wet.some((q) => Math.hypot(q.x - t.x, q.y - t.y) * s < 7 + t.r)) continue;
      out.push(t);
    }
    const ring = (dx: number, dy: number, k: number) => out.map((t) => { const r = t.r * k, cx = X(t.x) + t.r * dx, cy = Y(t.y) + t.r * dy; return `M${(cx - r).toFixed(1)} ${cy.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0z`; }).join("");
    return [ring(0.4, 0.5, 1), ring(0, 0, 1), ring(-0.25, -0.3, 0.5)];
  }, [g, w, height]);
  const light = p.dark ? 0.2 : 0.4;
  const stroke = { fill: "none", stroke: p.fairway, strokeWidth: Math.max(9, 34 * s), strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Course map of ${pack.name}`} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ backgroundColor: p.rough, height: tall, overflow: "hidden" }}>
      <Svg width={w} height={height}>
        <Defs><LinearGradient id="cmland" x1="0" y1="0" x2="0.4" y2="1"><Stop offset="0" stopColor={mix(p.rough, "#ffffff", p.dark ? 0.05 : 0.12)} /><Stop offset="1" stopColor={mix(p.rough, "#04140d", 0.12)} /></LinearGradient></Defs>
        <Rect x={0} y={0} width={w} height={height} fill="url(#cmland)" />
        <Path d={wood[0]} fill="#04140d" fillOpacity={0.08} />
        <Path d={wood[1]} fill={mix(p.rough, mix(p.green, "#0b3a24", 0.6), 0.4)} />
        <Path d={wood[2]} fill={mix(p.rough, mix(p.green, "#17573a", 0.3), 0.4)} fillOpacity={0.7} />
        {/* NHR: one path for each colour, so the whole course is a handful of shapes and not eighty */}
        {off.length ? <Path d={lines(off)} {...stroke} opacity={0.35} /> : null}
        <Path d={lines(on)} {...stroke} stroke={mix(p.rough, p.fairway, 0.4)} strokeWidth={stroke.strokeWidth + 4} />
        <Path d={lines(on)} {...stroke} />
        <Path d={lines(on)} {...stroke} strokeLinecap="butt" stroke={mix(p.fairway, "#ffffff", light)} strokeOpacity={0.55} strokeDasharray="4 4" />
        <Path d={area(g.holes.flatMap((h) => h.water))} fill={p.water} />
        <Path d={area(g.holes.map((h) => h.green))} fill={p.green} stroke={p.green} strokeWidth={3} strokeLinejoin="round" />
        {off.length ? <Path d={spots(off)} fill={p.muted} opacity={0.5} /> : null}
        <Path d={spots(on)} fill={p.surface} />
        {g.holes.map((h) => (h.line[0] ? <Label key={h.n} x={X(h.line[0].x)} y={Y(h.line[0].y) + 3.4} textAnchor="middle" fill={p.ink} fontSize={9.5} fontWeight="700" fontFamily="sans-serif">{String(h.n)}</Label> : null))}
      </Svg>
    </View>
  );
}, (a, b) => a.pack === b.pack && a.height === b.height && a.foot === b.foot && a.paint === b.paint && String(a.highlight) === String(b.highlight));

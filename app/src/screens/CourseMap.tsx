// NHR - Nahid Hasan Rayan
// CourseMap.tsx: all eighteen holes drawn from the course pack, turned to fill the width
import React, { memo, useMemo, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Polygon, Polyline, Text as Label } from "react-native-svg";
import { centroidOf, toMeters, type LatLng } from "../engine";
import type { Pack } from "../core/course";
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

// NHR: course map component; decorative, so screen readers get one short label
export const CourseMap = memo(function CourseMap({ pack, height = 250, highlight }: { pack: Pack; height?: number; highlight?: number[] }) {
  const { p } = useLook();
  const [w, setW] = useState(360);
  const g = useMemo(() => {
    const kept = turned.get(pack);
    if (kept) return kept;
    const made = turnedMap(pack);
    turned.set(pack, made);
    return made;
  }, [pack]);
  const pad = 15;
  const s = Math.min((w - 2 * pad) / (g.x1 - g.x0), (height - 2 * pad) / (g.y1 - g.y0));
  const X = (x: number) => w / 2 + (x - (g.x0 + g.x1) / 2) * s;
  const Y = (y: number) => height / 2 - (y - (g.y0 + g.y1) / 2) * s;
  const str = (a: Pt[]) => a.map((q) => `${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join(" ");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Course map of ${pack.name}`} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ backgroundColor: p.rough, height, overflow: "hidden" }}>
      <Svg width={w} height={height}>
        {g.holes.map((h) => <Polyline key={`f${h.n}`} points={str(h.line)} fill="none" stroke={p.fairway} strokeWidth={Math.max(9, 34 * s)} strokeLinecap="round" strokeLinejoin="round" opacity={!highlight || highlight.includes(h.n) ? 1 : 0.35} />)}
        {g.holes.flatMap((h) => h.water.map((z, i) => <Polygon key={`w${h.n}-${i}`} points={str(z)} fill={p.water} />))}
        {g.holes.map((h) => <Polygon key={`g${h.n}`} points={str(h.green)} fill={p.green} stroke={p.green} strokeWidth={3} strokeLinejoin="round" />)}
        {g.holes.map((h) => {
          const t = h.line[0];
          if (!t) return null;
          const on = !highlight || highlight.includes(h.n);
          return [<Circle key={`c${h.n}`} cx={X(t.x)} cy={Y(t.y)} r={7.5} fill={on ? p.ink : p.muted} opacity={on ? 1 : 0.5} />, <Label key={`t${h.n}`} x={X(t.x)} y={Y(t.y) + 3.4} textAnchor="middle" fill={p.bg} fontSize={9.5} fontWeight="700" fontFamily="sans-serif">{String(h.n)}</Label>];
        })}
      </Svg>
    </View>
  );
}, (a, b) => a.pack === b.pack && a.height === b.height && String(a.highlight) === String(b.highlight));

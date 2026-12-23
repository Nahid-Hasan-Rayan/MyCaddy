// NHR - Nahid Hasan Rayan
// shape.ts: small geometry for drawing
// NHR: turns every outline the same way round, so two that overlap in one path stay filled instead of cutting a hole
export function sameWay<P extends { x: number; y: number }>(a: P[]): P[] {
  let area = 0;
  for (let i = 0; i < a.length; i++) {
    const p = a[i]!, q = a[(i + 1) % a.length]!;
    area += p.x * q.y - q.x * p.y;
  }
  return area < 0 ? [...a].reverse() : a;
}

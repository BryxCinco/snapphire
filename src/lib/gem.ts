import type { Cut } from "./types.ts";
type P = [number, number];
const ring = (n: number, rx = 48, ry = rx, turn = -90): P[] => Array.from({ length: n }, (_, i) => { const a = ((360 / n) * i + turn) * (Math.PI / 180); return [50 + rx * Math.cos(a), 50 + ry * Math.sin(a)]; });
const box = (w: number, h: number, c: number): P[] => [[50 - w + c, 50 - h], [50 + w - c, 50 - h], [50 + w, 50 - h + c], [50 + w, 50 + h - c], [50 + w - c, 50 + h], [50 - w + c, 50 + h], [50 - w, 50 + h - c], [50 - w, 50 - h + c]];
const outlines: Record<Cut, P[]> = {
  round: ring(12), oval: ring(12, 37, 48), hex: ring(6), emerald: box(36, 48, 14), baguette: box(25, 48, 7), princess: box(43, 43, 6), cushion: box(45, 45, 19),
  pear: [[50, 2], [66, 25], [80, 47], [85, 66], [77, 84], [61, 96], [50, 98], [39, 96], [23, 84], [15, 66], [20, 47], [34, 25]],
  marquise: [[50, 1], [66, 17], [77, 35], [81, 50], [77, 65], [66, 83], [50, 99], [34, 83], [23, 65], [19, 50], [23, 35], [34, 17]],
  trillion: [[50, 6], [63, 14], [83, 47], [97, 78], [90, 88], [67, 92], [33, 92], [10, 88], [3, 78], [17, 47], [37, 14]],
  kite: [[50, 2], [70, 18], [88, 40], [70, 70], [50, 98], [30, 70], [12, 40], [30, 18]],
  heart: [[50, 20], [64, 8], [82, 8], [96, 24], [96, 44], [78, 70], [50, 96], [22, 70], [4, 44], [4, 24], [18, 8], [36, 8]],
};
export const CUTS = Object.keys(outlines) as Cut[];
export type Facet = { d: string; points: P[]; /** -1 darkest, 1 brightest */ light: number };
/** Splits a stone into its table (the flat top) and the facets around it. */
export function facets(cut: Cut, twist = 0): Facet[] {
  const o = outlines[cut], n = o.length, cx = o.reduce((s, p) => s + p[0], 0) / n, cy = o.reduce((s, p) => s + p[1], 0) / n;
  const co = Math.cos(twist), si = Math.sin(twist), k = n <= 8 ? 0.56 : 0.54;
  const t = o.map(([x, y]): P => { const dx = (x - cx) * k, dy = (y - cy) * k; return [cx + dx * co - dy * si, cy + dx * si + dy * co]; });
  const path = (ps: P[]) => "M" + ps.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L") + "Z";
  const lit = (ps: P[], j: number) => { const x = ps.reduce((s, p) => s + p[0], 0) / ps.length - cx, y = ps.reduce((s, p) => s + p[1], 0) / ps.length - cy, l = Math.hypot(x, y) || 1; return Math.max(-1, Math.min(1, (-0.5 * x - 0.86 * y) / l + j)); };
  const out: Facet[] = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a: P[] = [o[i], o[j], t[i]], b: P[] = [t[i], t[j], o[j]]; out.push({ d: path(a), points: a, light: lit(a, i % 2 ? 0.18 : -0.12) }, { d: path(b), points: b, light: lit(b, i % 2 ? -0.3 : 0.3) }); }
  out.push({ d: path(t), points: t, light: 0.42 }); return out;
}

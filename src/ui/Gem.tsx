import { useMemo } from "react";
import { facets } from "../lib/gem";
import type { Cut, Tone } from "../lib/types";
const shade = (l: number) => l >= 0 ? `color-mix(in oklab, var(--tone), white ${Math.round(l * 62)}%)` : `color-mix(in oklab, var(--tone), var(--gem-deep) ${Math.round(-l * 58)}%)`;
/** A cut stone. `lit` (0 to 1) is how many facets are filled in; used as progress. */
export function Gem({ cut, tone, size = 72, lit = 1, twist }: { cut: Cut; tone: Tone; size?: number | string; lit?: number; twist?: number }) {
  const f = useMemo(() => facets(cut, twist), [cut, twist]), on = Math.round(lit * f.length);
  return <svg className={`gem t-${tone}`} viewBox="0 0 100 100" style={{ width: size, height: size }} aria-hidden="true">{f.map((x, i) => <path key={i} d={x.d} className={i < on ? "" : "off"} style={i < on ? { fill: shade(x.light), stroke: shade(x.light) } : undefined} />)}</svg>;
}
/** The logo, without a background. With `lit` (0 to 1) it is the stone alone, filling up to show progress. */
export function Mark({ size, lit }: { size?: number; lit?: number }) {
  const style = size ? { width: size, height: size } : undefined;
  if (lit === undefined) return <img className="mark" style={style} src="/logo.webp" alt="" />;
  return <span className="mark" style={style}><img className="unlit" src="/logo-gem.webp" alt="" /><img src="/logo-gem.webp" alt="" style={{ clipPath: `inset(${(1 - lit) * 100}% 0 0 0)` }} /></span>;
}

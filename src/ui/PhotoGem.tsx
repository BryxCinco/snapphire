import { useEffect, useMemo, useState } from "react";
import { facets } from "../lib/gem";
import { useSay } from "./bits";
import { Backdrop } from "./Backdrop";
import { Icon } from "./icons";

const PHOTOS = ["corgi", "beach", "chat", "parrot", "paris", "payment", "kitten", "icedcoffee", "hills", "wifi", "macaw", "city", "karekare", "sunflowers", "boarding", "yorkie", "balloon", "concert", "receipt", "boardwalk", "game", "sea", "code", "friends", "cat", "notes", "coffee", "plant", "shop"].map((n) => `/facets/${n}.webp`);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The sapphire on the first screen. Every facet holds a photo, and they take turns changing. */
export function PhotoGem() {
  const t = useSay(), cuts = useMemo(() => facets("hex", 0.62).map((f) => { const x = f.points.map((p) => p[0]), y = f.points.map((p) => p[1]), left = Math.min(...x), top = Math.min(...y); return { ...f, x: left, y: top, w: Math.max(...x) - left, h: Math.max(...y) - top }; }), []);
  // Each facet keeps its last photo underneath, so the next one fades in over it.
  const [show, setShow] = useState(() => cuts.map((_, i) => [(cuts.length - 1 - i) % PHOTOS.length])), [moving, setMoving] = useState(() => !still());
  useEffect(() => {
    if (!moving) return;
    let turn = 0, next = cuts.length;
    const h = setInterval(() => { if (document.hidden) return; const at = (cuts.length - 1 + turn++ * 5) % cuts.length; setShow((s) => { const used = new Set(s.map((x) => x[x.length - 1])); while (used.has(next % PHOTOS.length)) next++; const n = next % PHOTOS.length; return s.map((x, i) => (i === at ? [x[x.length - 1], n] : x)); }); }, 1300);
    return () => clearInterval(h);
  }, [moving]);
  return <><div className="big-gem"><Backdrop moving={moving} /><svg className="stone" viewBox="0 0 100 100" aria-hidden="true"><defs>{cuts.map((f, i) => <clipPath key={i} id={`facet${i}`}><path d={f.d} /></clipPath>)}</defs>
    {cuts.map((f, i) => <g key={i} clipPath={`url(#facet${i})`}><path d={f.d} fill="#2746e6" />{show[i].map((n) => <image key={n} href={PHOTOS[n]} x={f.x} y={f.y} width={f.w} height={f.h} preserveAspectRatio="xMidYMid slice" />)}<path className="shade" d={f.d} fill={f.light >= 0 ? `color-mix(in oklab, #a9c0ff, white ${Math.round(f.light * 90)}%)` : `color-mix(in oklab, #a9c0ff, #2438b8 ${Math.round(-f.light * 85)}%)`} /></g>)}
    {cuts.map((f, i) => <path key={i} className="edge" d={f.d} />)}</svg></div>
    <button className="icon on-dark motion" onClick={() => setMoving(!moving)} aria-label={t(moving ? "pause" : "play")}><Icon n={moving ? "pause" : "play"} /></button></>;
}

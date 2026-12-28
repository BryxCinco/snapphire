// The first screen's background: the inside of a sapphire, with planes of light spreading out from the gem.
type P = [number, number];
const noise = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
const NIGHT = [5, 8, 48], ROYAL = [20, 38, 158], AZURE = [30, 84, 214], VIOLET = [84, 30, 160];

const RINGS = [34, 66, 104, 158, 236, 350, 520], SIDES = 11;
const ring = RINGS.map((r, j) => Array.from({ length: SIDES }, (_, i): P => {
  const a = ((i + (j % 2) / 2 + (noise(j * 31 + i) - 0.5) * 0.42) / SIDES) * Math.PI * 2, d = r * (0.88 + noise(j * 17 + i * 3) * 0.24);
  return [50 + Math.cos(a) * d, 50 + Math.sin(a) * d];
}));
const planes = ring.slice(1).flatMap((outer, j) => outer.flatMap((_, i) => {
  const inner = ring[j], n = (i + 1) % SIDES;
  return (j % 2 ? [[inner[i], outer[i], outer[n]], [inner[i], inner[n], outer[n]]] : [[inner[i], inner[n], outer[i]], [inner[n], outer[i], outer[n]]]).map((t, half) => {
    const x = (t[0][0] + t[1][0] + t[2][0]) / 3 - 50, y = (t[0][1] + t[1][1] + t[2][1]) / 3 - 50, far = Math.min(1, Math.hypot(x, y) / 230);
    const tilt = noise(j * 53 + i * 7 + half * 29), warm = Math.max(0, Math.min(1, (x * 0.5 + y) / 190));
    let c = mix(mix(AZURE, ROYAL, Math.min(1, far * 3)), NIGHT, Math.min(0.94, 0.08 + far * 0.5 + tilt * 0.46)); c = mix(c, VIOLET, warm * (0.2 + (1 - tilt) * 0.5));
    return { d: `M${t.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z`, fill: `rgb(${c.map(Math.round).join()})` };
  });
}));
const beams = [[201, 6, 0.3], [217, 2, 0.42], [152, 7, 0.22], [139, 2, 0.34], [262, 5, 0.24], [318, 5, 0.3], [70, 7, 0.24]].map(([a, w, o]) => {
  const at = (deg: number) => { const r = (deg * Math.PI) / 180; return `${(50 + Math.cos(r) * 460).toFixed(1)} ${(50 + Math.sin(r) * 460).toFixed(1)}`; };
  return { d: `M50 50L${at(a - w)}L${at(a + w)}Z`, o };
});
const glints = [[-22, 6, 2.4], [-8, 88, 1.8], [-66, 98, 1.5], [102, 8, 2.2], [106, 90, 1.6], [84, 106, 1.8], [-96, 4, 1.3], [-46, -22, 1.6], [4, 24, 1.2]];

export function Backdrop({ moving }: { moving: boolean }) {
  return <svg className={"backdrop" + (moving ? "" : " held")} viewBox="-250 -250 600 600" aria-hidden="true">
    <defs>
      <radialGradient id="halo"><stop stopColor="#9fe0ff" stopOpacity=".95" /><stop offset=".38" stopColor="#4a9dff" stopOpacity=".55" /><stop offset="1" stopColor="#2a5cf0" stopOpacity="0" /></radialGradient>
      <radialGradient id="beam" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="210"><stop offset=".18" stopColor="#a5dcff" /><stop offset="1" stopColor="#7fb4ff" stopOpacity="0" /></radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
    </defs>
    {planes.map((p, i) => <path key={i} d={p.d} fill={p.fill} stroke={p.fill} strokeWidth=".5" />)}
    <circle cx="50" cy="50" r="98" fill="url(#halo)" />
    <g filter="url(#soft)">{beams.map((b, i) => <path key={i} d={b.d} fill="url(#beam)" opacity={b.o} />)}</g>
    {glints.map(([x, y, r], i) => <path key={i} className="glint" style={{ animationDelay: `${-i * 1.3}s` }} fill="#fff" d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} />)}
  </svg>;
}

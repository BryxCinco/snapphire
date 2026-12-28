// Renders the 3D logo: a brilliant-cut sapphire with a camera lens for its top and photos circling it.
// A small ray tracer, so light really bends and bounces inside the stone. Output has no background.
import sharp from "sharp";
const V = (x, y, z) => [x, y, z], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => mul(a, 1 / Math.hypot(...a));
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rad = Math.PI / 180;

// The cut: every facet is a plane, and the stone is what lies behind all of them.
const TOP = 0.37, EDGE = 0.03, DEEP = 1.36, planes = [[0, 1, 0, TOP]], at = (turn, r, y) => V(Math.cos(turn * rad) * r, y, Math.sin(turn * rad) * r);
const face = (a, b, c) => { let n = unit(cross(sub(b, a), sub(c, a))), d = dot(n, a); if (d < 0) { n = mul(n, -1); d = -d; } planes.push([...n, d]); };
const TR = 0.655, SR = 0.84, PR = 0.3, sy = TOP - ((SR * Math.cos(22.5 * rad) - TR) / (1 - TR)) * (TOP - EDGE), py0 = -DEEP + PR * Math.cos(22.5 * rad) * (DEEP - EDGE);
for (let i = 0; i < 8; i++) { const t = i * 45, tip = at(t, 1, EDGE), low = at(t, 1, -EDGE);
  face(at(t, TR, TOP), at(t + 45, TR, TOP), at(t + 22.5, SR, sy)); // star
  face(at(t, TR, TOP), at(t - 22.5, SR, sy), tip); face(at(t - 22.5, PR, py0), V(0, -DEEP, 0), low); // the long facets above and below
  for (const s of [-22.5, 22.5]) { face(tip, at(t + s, 1, EDGE), at(t + s, SR, sy)); face(low, at(t + s, 1, -EDGE), at(t + s, PR, py0)); }
  for (const s of [11.25, 33.75]) planes.push([Math.cos((t + s) * rad), 0, Math.sin((t + s) * rad), Math.cos(11.25 * rad)]); }

const enter = (o, d) => { let t0 = 0, t1 = 1e9, hit = -1; for (let i = 0; i < planes.length; i++) { const p = planes[i], nd = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], t = (p[3] - dot(p, o)) / nd; if (nd < 0) { if (t > t0) { t0 = t; hit = i; } } else if (t < t1) t1 = t; if (t0 > t1) return null; } return hit < 0 ? null : { t: t0, i: hit }; };
const leave = (o, d) => { let t = 1e9, hit = 0; for (let i = 0; i < planes.length; i++) { const p = planes[i], nd = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (nd > 1e-7) { const k = (p[3] - dot(p, o)) / nd; if (k < t && k > -1e-5) { t = k; hit = i; } } } return { t: Math.max(t, 0), i: hit }; };
const edge = (p, skip) => { let m = 1e9; for (let i = 0; i < planes.length; i++) if (i !== skip) m = Math.min(m, (planes[i][3] - dot(planes[i], p)) / Math.sqrt(Math.max(1e-4, 1 - dot(planes[i], planes[skip]) ** 2))); return m; };

// The studio around the stone: a big soft light up left, cyan at the right, violet below.
const KEY = unit(V(-0.55, 0.75, 0.55)), RIM = unit(V(0.85, 0.35, -0.2)), LOW = unit(V(0.6, -0.55, 0.5)), FRONT = unit(V(-0.1, 0.25, 1));
const sky = (d) => { let c = mix([0.03, 0.07, 0.36], [0.16, 0.42, 1], smooth(-0.6, 0.9, d[1])); const put = (l, a, b, col) => { const k = smooth(a, b, dot(d, l)); c = add(c, mul(col, k)); };
  put(KEY, 0.8, 0.95, [1.15, 1.3, 1.45]); put(RIM, 0.78, 0.94, [0.2, 0.85, 1.25]); put(LOW, 0.7, 0.98, [0.5, 0.16, 0.85]); put(FRONT, 0.86, 0.97, [0.4, 0.62, 1]); return mul(c, 0.86 + 0.14 * Math.sin(d[0] * 9 + d[2] * 7)); };
const IOR = 1.62, bend = (d, n, e) => { const c = -dot(d, n), k = 1 - e * e * (1 - c * c); return k < 0 ? null : add(mul(d, e), mul(n, e * c - Math.sqrt(k))); }, bounce = (d, n) => sub(d, mul(n, 2 * dot(d, n)));
const fres = (c, f0 = 0.06) => f0 + (1 - f0) * (1 - clamp(c)) ** 5;

function stone(o, d, h, sizes) {
  const n = planes[h.i], p = add(o, mul(d, h.t)), f = fres(-dot(d, n)); let c = mul(sky(bounce(d, n)), f), q = p, r = unit(bend(d, n, 1 / IOR)), left = 1 - f, tint = [1, 1, 1], inside = [0, 0, 0];
  for (let k = 0; k < 7; k++) { const l = leave(q, r), m = planes[l.i]; q = add(q, mul(r, l.t)); tint = [tint[0] * Math.exp(-l.t * 0.5), tint[1] * Math.exp(-l.t * 0.27), tint[2] * Math.exp(-l.t * 0.05)];
    const out = bend(r, mul(m, -1), IOR), g = out ? fres(dot(out, m)) : 1; if (out) { const s = sky(unit(out)); inside = add(inside, [s[0] * tint[0] * left * (1 - g), s[1] * tint[1] * left * (1 - g), s[2] * tint[2] * left * (1 - g)]); left *= g; } if (left < 0.02) break; r = bounce(r, m); }
  // Real sparkle is noisy when small, so each facet also keeps a clear tone of its own.
  const kind = (h.i - 1) % 9, turn = Math.floor((h.i - 1) / 9), low = clamp(dot(n, LOW) - 0.35), k = clamp((h.i ? [0.86, 0.46, 0.62, 0.12, 0.2, 0.74, 0.78, 0.5, 0.5][kind] : 0.8) + (turn % 2 ? 0.1 : -0.08) + dot(n, KEY) * 0.16 - 0.08 + (p[1] - planes[0][3] * 0.4) * (kind === 1 ? 0.9 : 0.35) - (p[0] - n[0] * 0.8) * 0.45);
  let tone = k < 0.5 ? mix([0.03, 0.07, 0.5], [0.13, 0.36, 1.02], k * 2) : mix([0.13, 0.36, 1.02], [0.8, 0.95, 1.12], k * 2 - 1); tone = mix(tone, [0.42, 0.14, 0.95], low * 0.7);
  c = add(c, mix(mul(inside, 1.6), tone, 0.66)); const e = edge(p, h.i), w = sizes; c = mix(c, [0.82, 0.94, 1.15], 0.72 * (1 - smooth(w * 0.35, w, e)));
  return { c, p, n };
}

// The lens sits in a raised ring on the flat top.
const R1 = 0.555, R0 = 0.44, RAISE = 0.055, N = 7, HOLE = 0.135, blades = [[0.7, 0.82, 1], [0.44, 0.58, 0.98], [0.26, 0.36, 0.84], [0.46, 0.34, 0.86], [0.66, 0.52, 1], [0.36, 0.66, 1], [0.62, 0.8, 1]];
function iris(x, z) { const s = []; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI + 0.3; s.push(x * Math.cos(a) + z * Math.sin(a) - HOLE); }
  const r = Math.hypot(x, z); let c; const far = Math.max(...s); if (far < 0) c = mix([0.02, 0.03, 0.14], [0.14, 0.1, 0.4], smooth(-0.13, 0, far) * 0.8); else { let i = 0; while (i < N && !(s[i] > 0 && s[(i + 1) % N] <= 0)) i++; i %= N; const seam = Math.min(s[i], -s[(i + 1) % N]); c = mul(mix(blades[i], blades[(i + 2) % N], clamp(r / R0)), 0.5 + 0.55 * smooth(0, 0.16, s[i])); c = mix([0.03, 0.05, 0.2], c, smooth(0.002, 0.012, seam)); }
  c = mul(c, 1 - 0.65 * smooth(R0 * 0.8, R0, r)); const a = Math.atan2(z, x); c = add(c, mul([0.75, 0.85, 1], 0.75 * smooth(0.27, 0.31, r) * (1 - smooth(0.35, 0.385, r)) * smooth(0.5, 0.2, Math.abs(a + 2.35)))); return add(c, mul([0.25, 0.4, 0.9], 0.3 * smooth(0.3, 0, Math.hypot(x + 0.1, z + 0.08)))); }
function lens(o, d) { let best = null; const cap = TOP + RAISE, t = (cap - o[1]) / d[1], x = o[0] + d[0] * t, z = o[2] + d[2] * t, r = Math.hypot(x, z);
  if (d[1] < 0 && r < R1 && r > R0) { const k = (r - R0) / (R1 - R0), lean = (k - 0.5) * 1.5, n = unit(V((x / r) * lean, 1, (z / r) * lean)); let c = mul(sky(bounce(d, n)), 0.42); c = add(mul(c, 0.8), [0.02, 0.03, 0.11]); if (Math.abs(k - 0.42) < 0.05) c = mul(c, 0.3); if (k > 0.93 || k < 0.05) c = mix(c, [0.6, 0.78, 1], 0.7); return { t, c }; }
  if (d[1] < 0 && r <= R0) { const g = (TOP + 0.005 - o[1]) / d[1], gx = o[0] + d[0] * g, gz = o[2] + d[2] * g; if (Math.hypot(gx, gz) < R0) return { t: g, c: iris(gx, gz) }; return { t, c: [0.03, 0.05, 0.19] }; }
  const a = d[0] ** 2 + d[2] ** 2, b = o[0] * d[0] + o[2] * d[2], q = b * b - a * (o[0] ** 2 + o[2] ** 2 - R1 * R1); if (q > 0) { const s = (-b - Math.sqrt(q)) / a, y = o[1] + d[1] * s; if (y > TOP && y < cap) { const n = V((o[0] + d[0] * s) / R1, 0, (o[2] + d[2] * s) / R1); best = { t: s, c: add(mul(sky(bounce(d, n)), 0.3), [0.02, 0.04, 0.16]) }; } } return best; }

const view = { eye: V(0, 2.35, 5.8), at: V(0, -0.4, 0) }, W = unit(sub(view.at, view.eye)), U = unit(cross(W, V(0, 1, 0))), Y = cross(U, W);
const load = async (n) => { const { data, info } = await sharp(`public/facets/${n}.webp`).resize(220, 176).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const pick = (im, u, v) => { const i = (Math.min(im.h - 1, Math.floor(v * im.h)) * im.w + Math.min(im.w - 1, Math.floor(u * im.w))) * 3; return [im.data[i] / 255, im.data[i + 1] / 255, im.data[i + 2] / 255]; };
const lean = 21 * rad, orbit = (deg, r, y) => { const a = deg * rad, x = Math.cos(a) * r, z = Math.sin(a) * r; return V(x * Math.cos(lean), x * Math.sin(lean) + y, z); };
/** Each photo: place around the ring in degrees, size, roll, picture. 90 is right in front. */
const RING = [[-34, 0.3, 12, "city"], [-6, 0.34, -10, "hills"], [21, 0.38, 13, "balloon"], [50, 0.42, 19, "beach"], [82, 0.53, -13, "sunflowers"], [114, 0.42, -5, "corgi"], [143, 0.37, 11, "paris"], [172, 0.33, -15, "kitten"]];
const TAB = [[84, 1.02, -10, "hills"]];
async function cards(list, r, y) { return Promise.all(list.map(async ([a, s, roll, pic]) => { const c = orbit(a, r, y), out = unit(V(c[0], 0, c[2])), n = unit(add(mul(out, 0.5), mul(W, -0.8))), k = roll * rad, u0 = unit(cross(V(0, 1, 0), n)), v0 = cross(n, u0); return { c, n, u: add(mul(u0, Math.cos(k)), mul(v0, Math.sin(k))), v: sub(mul(v0, Math.cos(k)), mul(u0, Math.sin(k))), s, im: await load(pic) }; })); }
const HX = 0.5, HY = 0.47, CR = 0.075, round = (x, y) => { const a = Math.abs(x) - HX + CR, b = Math.abs(y) - HY + CR; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - CR; };
function photo(k, o, d) { const p = sub(o, k.c), H = 0.036; const O = [dot(p, k.u) / k.s, dot(p, k.v) / k.s, dot(p, k.n) / k.s], D = [dot(d, k.u) / k.s, dot(d, k.v) / k.s, dot(d, k.n) / k.s]; const t0 = (H - O[2]) / D[2], t1 = (-H - O[2]) / D[2], a = Math.min(t0, t1), b = Math.max(t0, t1);
  for (let i = 0; i <= 8; i++) { const t = a + ((b - a) * i) / 8, x = O[0] + D[0] * t, y = O[1] + D[1] * t, q = round(x, y); if (q < 0) { const front = D[2] < 0; if (i > 0) return { t, c: mix([0.42, 0.62, 1], [0.8, 0.92, 1.1], clamp(0.5 + y)) };
      if (!front) return { t, c: [0.5, 0.66, 1] }; const u = (x + 0.42) / 0.84, v = (0.39 - y) / 0.67; let c = mix([0.8, 0.89, 1.02], [1, 1.02, 1.05], clamp(0.5 + y - x * 0.3)); if (q > -0.018) c = [1.08, 1.1, 1.12]; if (u > 0 && u < 1 && v > 0 && v < 1) { c = pick(k.im, u, v); c = add(mul(c, 0.97), mul([0.3, 0.38, 0.5], 0.55 * smooth(0.03, -0.03, Math.abs(x + y * 0.55 + 0.17) - 0.1))); if (Math.min(u, 1 - u, v, 1 - v) < 0.018) c = mul(c, 0.72); } return { t, c }; } } return null; }

async function render(size, ss, list, { r = 1.16, y = -0.22, box = 2.6, line = 0.009, cy = 0, cx = 0 } = {}) {
  const ring = await cards(list, r, y), out = Buffer.alloc(size * size * 4), dist = Math.hypot(...sub(view.at, view.eye));
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) { let R = 0, G = 0, B = 0, A = 0;
    for (let s = 0; s < ss * ss; s++) { const x = ((px + ((s % ss) + 0.5) / ss) / size - 0.5) * box + cx, yy = (0.5 - (py + (Math.floor(s / ss) + 0.5) / ss) / size) * box + cy, d = unit(add(mul(W, dist), add(mul(U, x), mul(Y, yy)))), o = view.eye; let hit = null;
      const g = enter(o, d); if (g) hit = { t: g.t, g }; const l = lens(o, d); if (l && (!hit || l.t < hit.t + 1e-4)) hit = l;
      for (const k of ring) { const q = photo(k, o, d); if (q && (!hit || q.t < hit.t)) hit = { ...q, card: k }; } if (!hit) continue;
      let c = hit.c, p = add(o, mul(d, hit.t)); if (hit.g) c = stone(o, d, hit.g, line).c;
      const L = unit(V(-0.28, 0.75, 0.75)); for (const k of ring) if (k !== hit.card) { const q = sub(k.c, p), along = dot(q, L); if (along > 0.02 && along < 1.4) { const z = sub(q, mul(L, along)), e = Math.hypot(...z) / k.s; c = mul(c, 1 - 0.42 * smooth(0.82, 0.3, e)); } }
      R += clamp(c[0]); G += clamp(c[1]); B += clamp(c[2]); A++; }
    const i = (py * size + px) * 4; if (A) { out[i] = (R / A) * 255; out[i + 1] = (G / A) * 255; out[i + 2] = (B / A) * 255; out[i + 3] = (A / (ss * ss)) * 255; } }
  const spot = (p) => { const d = sub(p, view.eye), t = dist / dot(d, W); return [((dot(d, U) * t - cx) / box + 0.5) * size, (0.5 - (dot(d, Y) * t - cy) / box) * size]; };
  const glint = (p, w) => { const [x, y] = spot(p), e = (w / box) * size; return `<circle cx="${x}" cy="${y}" r="${e * 0.75}" fill="url(#g)"/><path d="M${x} ${y - e}Q${x + e * 0.05} ${y - e * 0.05} ${x + e} ${y}Q${x + e * 0.05} ${y + e * 0.05} ${x} ${y + e}Q${x - e * 0.05} ${y + e * 0.05} ${x - e} ${y}Q${x - e * 0.05} ${y - e * 0.05} ${x} ${y - e}Z" fill="#fff"/>`; };
  const shine = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g"><stop stop-color="#d9f4ff" stop-opacity=".85"/><stop offset="1" stop-color="#7fd0ff" stop-opacity="0"/></radialGradient></defs>${glint(at(157.5, SR, sy), 0.15)}${glint(at(112.5, 1, 0), 0.11)}</svg>`;
  return sharp(await sharp(out, { raw: { width: size, height: size, channels: 4 } }).composite([{ input: Buffer.from(shine) }]).png().toBuffer());
}
export const art = { logo: (size, ss = 3) => render(size, ss, RING), gem: (size, ss = 3) => render(size, ss, [], { box: 2.2, cy: -0.02 }), tab: (size, ss = 4) => render(size, ss, TAB, { r: 1.05, y: -0.25, box: 2.4, line: 0.02, cy: -0.02 }) };

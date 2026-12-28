import { OTHER } from "./albums.ts";
import { isPayment } from "./extract.ts";
import type { Album, Details } from "./types.ts";

export type AlbumVectors = { id: string; vectors: Float32Array[] };

const dot = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/** How well the picture matches each album, 0 to 1, adding up to 1. */
export function visualScores(image: Float32Array, albums: AlbumVectors[]) {
  const best = albums.filter((x) => x.vectors.length).map((x) => ({ id: x.id, s: Math.max(...x.vectors.map((v) => dot(image, v))) * 100 }));
  const top = Math.max(...best.map((b) => b.s));
  const sum = best.reduce((n, b) => n + Math.exp(b.s - top), 0);
  return new Map(best.map((b) => [b.id, Math.exp(b.s - top) / sum]));
}

/** Evidence from the words and details found in the picture. */
export function textScores(text: string, d: Details, albums: Album[]) {
  const s = new Map<string, number>();
  const add = (id: string, n: number) => s.set(id, (s.get(id) ?? 0) + n);
  const words = text.match(/[\p{L}]{3,}/gu)?.length ?? 0;
  if (d.payment) add("payments", isPayment(text) ? 1.6 : 0.9);
  if (d.receipt) add("receipts", d.receipt.total ? 1.6 : 0.8);
  if (d.flight) add("tickets", d.flight.number ? 1.6 : 1);
  if (d.wifi) add("codes", 1.6);
  else if (d.qr && words < 60) add("codes", 0.9);
  const code = text.match(/\b(import|export|const|function|return|class|def|public|void|npm|TypeError|undefined|console)\b|[{};]\s*$|=>|<\/\w+>/gm)?.length ?? 0;
  if (code >= 5) add("code", 1.2);
  if (/\b(add to cart|buy now|add to bag|free shipping|sold by|checkout)\b/i.test(text)) add("shopping", 1.1);
  if (/\b(active now|seen|typing|delivered|type a message|message\.\.\.|online)\b/i.test(text) && words < 150) add("chats", 0.35);
  if (words > 40) add("documents", 0.7);
  // Long lists such as recipes look like receipts, but a receipt has a total or prices.
  if (words > 30 && !d.receipt && (text.match(/\d+[.,]\d{2}\b/g)?.length ?? 0) < 2) add("receipts", -0.6);
  for (const al of albums) {
    if (al.builtIn) continue;
    // Albums the person made win when their own words appear in the picture.
    const keys = [al.name, ...(al.hint ?? "").split(/[,.\n]/)].map((k) => k.trim().toLowerCase()).filter((k) => k.length > 2);
    if (keys.some((k) => new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text))) add(al.id, 1.8);
  }
  return s;
}

/** Below this, the app says "Other" instead of guessing. */
export const SURE_ENOUGH = 0.28;

export function decide(image: Float32Array | null, vectors: AlbumVectors[], text: string, d: Details, albums: Album[]) {
  const total = image ? visualScores(image, vectors) : new Map<string, number>();
  for (const [id, n] of textScores(text, d, albums)) total.set(id, (total.get(id) ?? 0) + n);
  const known = new Set(albums.map((x) => x.id));
  const [best] = [...total].filter(([id]) => known.has(id)).sort((a, b) => b[1] - a[1]);
  return best && best[1] >= SURE_ENOUGH ? { albumId: best[0], score: best[1] } : { albumId: OTHER, score: best?.[1] ?? 0 };
}

export function topSubjects(image: Float32Array, subjects: { word: string; vector: Float32Array }[], max = 3) {
  const s = subjects.map((x) => ({ w: x.word, s: dot(image, x.vector) * 100 })).sort((a, b) => b.s - a.s);
  return s.filter((x) => x.s > s[0].s - 1.6 && x.s > 22).slice(0, max).map((x) => x.w);
}
export const similarity = dot;

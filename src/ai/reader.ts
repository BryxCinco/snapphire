import type { Worker as OcrWorker } from "tesseract.js";
import type { AlbumVectors } from "../lib/decide";

let worker: Worker | null = null, seq = 0;
const waiting = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>();

function call<T>(kind: "load" | "image" | "text", payload?: unknown) {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); if (data.error) w?.no(new Error(data.error)); else w?.ok(data.result); };
    worker.onerror = (e) => { waiting.forEach((w) => w.no(new Error(e.message || "The photo reader stopped."))); waiting.clear(); worker?.terminate(); worker = null; };
  }
  return new Promise<T>((ok, no) => { waiting.set(++seq, { ok, no }); worker!.postMessage({ id: seq, kind, payload }); });
}
export const loadReader = () => call<true>("load");
export const imageVector = (b: Blob) => call<Float32Array>("image", b);
export const textVectors = (s: string[]) => call<Float32Array[]>("text", s);

type Known = { albums: Record<string, Float32Array[]>; subjects: { word: string; vector: Float32Array }[] };
let known: Promise<Known> | null = null;
export const knownVectors = () => (known ??= fetch("/ai/vectors.json").then((r) => { if (!r.ok) throw new Error("Missing AI files"); return r.json(); }).then((j) => ({
  albums: Object.fromEntries(Object.entries(j.albums as Record<string, number[][]>).map(([k, v]) => [k, v.map((x) => Float32Array.from(x))])),
  subjects: j.subjects.map((s: any) => ({ word: s.word, vector: Float32Array.from(s.vector) })),
})).catch((e) => { known = null; throw e; }));

const custom = new Map<string, Float32Array[]>();
export async function albumVectors(albums: { id: string; prompts: string[]; builtIn: boolean }[]): Promise<AlbumVectors[]> {
  const k = await knownVectors(), out: AlbumVectors[] = [];
  for (const a of albums) {
    if (a.builtIn) { out.push({ id: a.id, vectors: k.albums[a.id] ?? [] }); continue; }
    const key = a.prompts.join("|");
    if (!custom.has(key)) custom.set(key, await textVectors(a.prompts));
    out.push({ id: a.id, vectors: custom.get(key)! });
  }
  return out;
}

/** Two text readers on faster devices, so two photos can be read at once. */
export const LANES = (navigator.hardwareConcurrency || 1) >= 6 ? 2 : 1;
const ocr: (Promise<OcrWorker> | null)[] = [];
export const warmText = (lane = 0) => (ocr[lane] ??= import("tesseract.js").then((t) => t.createWorker("eng", 1, { workerPath: "/ai/ocr/worker.min.js", corePath: "/ai/ocr", langPath: "/ai/ocr", workerBlobURL: false, gzip: false })).catch((e) => { ocr[lane] = null; throw e; }));
export async function readText(canvas: HTMLCanvasElement, lane = 0) {
  const { data } = await (await warmText(lane)).recognize(canvas);
  return data.confidence > 55 ? data.text.trim() : "";
}

export async function draw(blob: Blob, maxW: number, maxH = maxW) {
  const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
  const k = Math.min(1, maxW / bmp.width, maxH / bmp.height), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, c.width, c.height);
  const size = { width: bmp.width, height: bmp.height }; bmp.close();
  return { canvas: c, ...size };
}
export async function readQr(canvas: HTMLCanvasElement) {
  const { default: jsQR } = await import("jsqr");
  const k = Math.min(1, 1000 / Math.max(canvas.width, canvas.height)), c = document.createElement("canvas");
  c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
  const g = c.getContext("2d", { willReadFrequently: true })!; g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, c.width, c.height);
  const px = g.getImageData(0, 0, c.width, c.height);
  return jsQR(px.data, px.width, px.height)?.data?.trim() || null;
}

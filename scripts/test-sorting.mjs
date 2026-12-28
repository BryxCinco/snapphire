// Usage: node scripts/test-sorting.mjs <clip|tiny> <photos dir>
import * as T from "@huggingface/transformers";
import { createWorker } from "tesseract.js";
import jsQR from "jsqr"; import sharp from "sharp"; import { readdirSync } from "node:fs";
import { BUILT_IN, SUBJECTS } from "../src/lib/albums.ts"; import { extract } from "../src/lib/extract.ts"; import { decide, topSubjects } from "../src/lib/decide.ts";
const [which, dir] = process.argv.slice(2);
T.env.localModelPath = "public/ai/models/"; T.env.allowRemoteModels = false;
const o = { dtype: "q8" };
const tok = await T.AutoTokenizer.from_pretrained(which), proc = await T.AutoProcessor.from_pretrained(which);
const norm = (t) => { const [n, k] = t.dims; return Array.from({ length: n }, (_, i) => { const v = t.data.slice(i * k, i * k + k); const l = Math.hypot(...v); return v.map((x) => x / l); }); };
let embT, embI;
if (which === "clip") {
  const tm = await T.CLIPTextModelWithProjection.from_pretrained(which, o), vm = await T.CLIPVisionModelWithProjection.from_pretrained(which, o);
  embT = async (s) => norm((await tm(tok(s, { padding: true, truncation: true }))).text_embeds); embI = async (im) => norm((await vm(await proc(im))).image_embeds)[0];
} else {
  const m = await T.AutoModel.from_pretrained(which, o); const im0 = await proc(new T.RawImage(new Uint8ClampedArray(224 * 224 * 3), 224, 224, 3));
  embT = async (s) => norm((await m({ ...tok(s, { padding: "max_length", max_length: 77, truncation: true }), ...im0 })).text_embeds); const t0 = tok(["x"], { padding: "max_length", max_length: 77 });
  embI = async (im) => norm((await m({ ...t0, ...(await proc(im)) })).image_embeds)[0];
}
const vecs = []; for (const a of BUILT_IN) vecs.push({ id: a.id, vectors: a.prompts.length ? await embT(a.prompts) : [] });
const sv = await embT(SUBJECTS.map((s) => `a photo of ${s}`)); const subj = SUBJECTS.map((word, i) => ({ word, vector: sv[i] }));
const ocr = await createWorker("eng", 1, { langPath: "public/ai/ocr", gzip: false, cachePath: "node_modules/.cache" });
const want = { payment: "payments", receipt: "receipts", wifi: "codes", chat: "chats", code: "code", boarding: "tickets", notes: "documents", shop: "shopping", paris: "places", sunflowers: "places", corgi: "animals", karekare: "food", beach: "places", concert: "tickets", cat: "animals", game: "games", parrot: "animals", icedcoffee: "food", meme: "memes", boardwalk: "places", barbecue: "food", paluwagan: "chats", yorkie: "animals", recipe: "documents", macaw: "animals" };
const files = [...readdirSync("public/samples").map((f) => ["public/samples/" + f, want[f.split(".")[0]], 1]), ...readdirSync(dir).map((f) => [dir + "/" + f, f.split("__")[0].toLowerCase(), 0])];
const tally = {}; let ti = 0, to = 0;
for (const [f, exp, sample] of files) {
  const png = await sharp(f).flatten({ background: "#fff" }).png().toBuffer();
  let a = performance.now(); const v = await embI(await T.RawImage.fromBlob(new Blob([png]))); ti += performance.now() - a;
  a = performance.now(); const { data } = await ocr.recognize(await sharp(png).resize(1400, 1800, { fit: "inside", withoutEnlargement: true }).toBuffer()); to += performance.now() - a;
  const px = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const qr = jsQR(new Uint8ClampedArray(px.data), px.info.width, px.info.height)?.data;
  const text = data.confidence > 55 ? data.text : ""; const d = extract(text, qr); const r = decide(v, vecs, text, d, BUILT_IN);
  const g = (tally[sample ? "samples" : exp] ??= [0, 0]); g[1]++; if (r.albumId === exp) g[0]++; else console.log("MISS", f.split("/").pop(), "->", r.albumId, r.score.toFixed(2));
  if (sample) console.log(f.split("/").pop(), JSON.stringify(d), topSubjects(v, subj).join("/"));
}
console.log(which, tally, "image ms", (ti / files.length).toFixed(0), "ocr ms", (to / files.length).toFixed(0)); await ocr.terminate();

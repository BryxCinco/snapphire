// Puts everything the app needs to read photos into public/ai, so it is served
// with the app and nothing is fetched from another company's server.
import * as T from "@huggingface/transformers";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { BUILT_IN, SUBJECTS } from "../src/lib/albums.ts";
const M = "public/ai/models/clip", HF = "https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/main/";
for (const d of ["public/ai/ort", "public/ai/ocr"]) rmSync(d, { recursive: true, force: true });
for (const d of [M + "/onnx", "public/ai/ort", "public/ai/ocr"]) mkdirSync(d, { recursive: true });
for (const f of ["config.json", "preprocessor_config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "onnx/vision_model_quantized.onnx", "onnx/text_model_quantized.onnx"]) {
  if (existsSync(`${M}/${f}`)) continue;
  for (let tries = 1; ; tries++) {
    try { const r = await fetch(HF + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); writeFileSync(`${M}/${f}`, Buffer.from(await r.arrayBuffer())); break; }
    catch (e) { if (tries === 4) throw e; await new Promise((ok) => setTimeout(ok, tries * 3000)); }
  }
  console.log("downloaded", f);
}
for (const f of readdirSync("node_modules/onnxruntime-web/dist")) if (/^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/.test(f)) cpSync("node_modules/onnxruntime-web/dist/" + f, "public/ai/ort/" + f);
for (const f of readdirSync("node_modules/tesseract.js-core")) if (/lstm\.wasm\.js$/.test(f)) cpSync("node_modules/tesseract.js-core/" + f, "public/ai/ocr/" + f);
cpSync("node_modules/tesseract.js/dist/worker.min.js", "public/ai/ocr/worker.min.js");
// Unpacked, because Android's build tools rename .gz files.
writeFileSync("public/ai/ocr/eng.traineddata", gunzipSync(readFileSync("node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz")));
// Album and label phrases never change, so their vectors are computed once here.
T.env.localModelPath = "public/ai/models/"; T.env.allowRemoteModels = false;
const tok = await T.AutoTokenizer.from_pretrained("clip"), tm = await T.CLIPTextModelWithProjection.from_pretrained("clip", { dtype: "q8" });
const embed = async (s) => { const { text_embeds: t } = await tm(tok(s, { padding: true, truncation: true })); const [n, k] = t.dims; return Array.from({ length: n }, (_, i) => { const v = t.data.slice(i * k, i * k + k), l = Math.hypot(...v); return Array.from(v, (x) => +(x / l).toFixed(4)); }); };
const albums = {}; for (const a of BUILT_IN) if (a.prompts.length) albums[a.id] = await embed(a.prompts);
const sv = await embed(SUBJECTS.map((s) => `a photo of ${s}`));
writeFileSync("public/ai/vectors.json", JSON.stringify({ albums, subjects: SUBJECTS.map((word, i) => ({ word, vector: sv[i] })) }));
console.log("AI files ready");

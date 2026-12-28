import { AutoProcessor, CLIPTokenizer, CLIPTextModelWithProjection, CLIPVisionModelWithProjection, RawImage, env, type Tensor } from "@huggingface/transformers";

const base = new URL("/ai/", self.location.origin).href;
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = base + "models/";
env.useBrowserCache = false; // the service worker keeps the files offline
env.backends.onnx.wasm!.wasmPaths = base + "ort/";
env.backends.onnx.wasm!.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

const opts = { dtype: "q8", device: "wasm" } as const;
const json = async (f: string) => { const r = await fetch(`${base}models/clip/${f}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
// Built by hand: the library's own loader doesn't find tokenizer files served by the app itself.
const loadTokenizer = async () => new CLIPTokenizer(await json("tokenizer.json"), await json("tokenizer_config.json"));
let vision: Promise<[any, any]> | null = null, words: Promise<[any, any]> | null = null;
const loadVision = () => (vision ??= Promise.all([AutoProcessor.from_pretrained("clip"), CLIPVisionModelWithProjection.from_pretrained("clip", opts)]).catch((e) => { vision = null; throw e; }));
const loadWords = () => (words ??= Promise.all([loadTokenizer(), CLIPTextModelWithProjection.from_pretrained("clip", opts)]).catch((e) => { words = null; throw e; }));

function rows(t: Tensor) {
  const [n, k] = t.dims, data = t.data as Float32Array;
  return Array.from({ length: n }, (_, i) => { const v = data.slice(i * k, i * k + k); const l = Math.hypot(...v); return v.map((x) => x / l); });
}

self.onmessage = async ({ data: { id, kind, payload } }) => {
  try {
    let result: unknown = true;
    if (kind === "load") await loadVision();
    if (kind === "image") { const [p, m] = await loadVision(); result = rows((await m(await p(await RawImage.fromBlob(payload)))).image_embeds)[0]; }
    if (kind === "text") { const [t, m] = await loadWords(); result = rows((await m(t(payload, { padding: true, truncation: true }))).text_embeds); }
    self.postMessage({ id, result });
  } catch (e) { self.postMessage({ id, error: e instanceof Error ? e.message : String(e) }); }
};

// Copies the photo model and album vectors made by ../scripts/setup-ai.mjs into this app.
// Usage: node scripts/setup.mjs [folder that holds public/ai]
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
const ai = (process.argv[2] ?? "..") + "/public/ai/", assets = "modules/photo-reader/android/src/main/assets/";
if (!existsSync(ai + "vectors.json")) throw new Error(`Run "node scripts/setup-ai.mjs" in the main project first.`);
mkdirSync(assets, { recursive: true }); mkdirSync("assets", { recursive: true });
copyFileSync(ai + "models/clip/onnx/vision_model_quantized.onnx", assets + "clip-vision.onnx");
copyFileSync(ai + "vectors.json", "assets/vectors.json");
console.log("Ready");

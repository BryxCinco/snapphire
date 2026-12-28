import react from "@vitejs/plugin-react";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { defineConfig } from "vite";
// connect-src 'self' means the browser itself blocks sending photos anywhere else.
const csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'none'";
const isolate = { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" };
export default defineConfig({
  plugins: [react(), { name: "csp", apply: "build", transformIndexHtml: (h) => h.replace("<title>", `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <title>`) },
    { name: "offline", apply: "build", closeBundle() {
      // The reader's engine is served from /ai/ort, so the bundled copy is dead weight.
      for (const f of readdirSync("dist/assets")) if (f.endsWith(".wasm")) rmSync("dist/assets/" + f);
      const files = readdirSync("dist/assets").map((f) => "/assets/" + f);
      writeFileSync("dist/sw.js", readFileSync("dist/sw.js", "utf8").replace('VERSION = "dev", FILES = []', `VERSION = "${Date.now()}", FILES = ${JSON.stringify(files)}`));
    } }],
  worker: { format: "es" }, server: { port: 5180, headers: isolate }, preview: { port: 4180, headers: isolate }, build: { target: "es2022", chunkSizeWarningLimit: 1500 },
});

// Keeps the app and its photo reader available offline. Photos never pass through here.
// The build fills in the version and the file list.
const VERSION = "dev", FILES = [];
const APP = `snapphire-app-${VERSION}`, AI = "snapphire-ai-v2";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(APP).then((c) => c.addAll(["/", "/manifest.webmanifest", "/favicon-32.png", "/favicon-96.png", "/logo.webp", "/logo-gem.webp", ...FILES]))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== APP && x !== AI).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const keep = async (name, req, res) => { if (res.ok && res.status === 200) await (await caches.open(name)).put(req, res.clone()).catch(() => {}); return res; };
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") { e.respondWith(fetch(e.request).then((r) => keep(APP, "/", r)).catch(() => caches.match("/", { ignoreVary: true }))); return; }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit || fetch(e.request).then((r) => keep(u.pathname.startsWith("/ai/") ? AI : APP, e.request, r))));
});

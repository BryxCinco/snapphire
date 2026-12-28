import sharp from "sharp"; import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs"; import { art } from "./render-logo.mjs";
// The logo itself has no background. Only home screen icons get one, because phones and the App Store require it.
mkdirSync("store", { recursive: true });
/** Trims the empty edges, then centers the picture in a square. */
const square = async (img) => { const { data, info } = await img.png().toBuffer().then((b) => sharp(b).trim({ threshold: 2 }).toBuffer({ resolveWithObject: true })); const s = Math.max(info.width, info.height), x = s - info.width, y = s - info.height; return sharp(data).extend({ left: x >> 1, right: x - (x >> 1), top: y >> 1, bottom: y - (y >> 1), background: "#0000" }).png().toBuffer(); };
const logo = await square(await art.logo(1400)), gem = await square(await art.gem(560)), tab = await square(await art.tab(512));
const fit = (img, s) => sharp(img).resize(s, s).png().toBuffer();
await sharp(logo).resize(420).webp({ quality: 88, alphaQuality: 95 }).toFile("public/logo.webp");
await sharp(gem).resize(320).webp({ quality: 88, alphaQuality: 95 }).toFile("public/logo-gem.webp");
for (const s of [32, 96]) writeFileSync(`public/favicon-${s}.png`, await fit(tab, s));
writeFileSync("store/logo-transparent.png", await fit(logo, 1024));
const back = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1c4f9c"/><stop offset=".52" stop-color="#101f63"/><stop offset="1" stop-color="#3a1767"/></linearGradient><radialGradient id="glow"><stop stop-color="#5aa2ff" stop-opacity=".6"/><stop offset="1" stop-color="#5aa2ff" stop-opacity="0"/></radialGradient></defs><rect width="100" height="100" fill="url(#bg)"/><circle cx="50" cy="48" r="46" fill="url(#glow)"/>`;
const icon = async (s, share) => { const w = Math.round(s * share), at = Math.round((s - w) / 2); return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100">${back}</svg>`)).composite([{ input: await fit(logo, w), left: at, top: at }]).png().toBuffer(); };
for (const [f, s, k] of [["public/icon-192.png", 192, 0.84], ["public/icon-512.png", 512, 0.84], ["public/icon-maskable.png", 512, 0.66], ["public/apple-touch-icon.png", 180, 0.84], ["store/app-icon-1024.png", 1024, 0.84]]) await sharp(await icon(s, k)).flatten({ background: "#101f63" }).removeAlpha().png().toFile(f);

// Android launcher icons and splash
const res = "android/app/src/main/res/";
if (existsSync(res)) {
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  const bare = async (s, k) => { const w = Math.round(s * k), a = Math.floor((s - w) / 2), b = s - w - a; return sharp(await fit(logo, w)).extend({ left: a, right: b, top: a, bottom: b, background: "#0000" }).png().toBuffer(); };
  for (const [d, s] of Object.entries(sizes)) {
    const dir = res + "mipmap-" + d + "/"; if (!existsSync(dir)) continue;
    await sharp(await icon(s, 0.8)).png().toFile(dir + "ic_launcher.png");
    await sharp(await icon(s, 0.7)).composite([{ input: Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`), blend: "dest-in" }]).png().toFile(dir + "ic_launcher_round.png");
    await sharp(await bare(Math.round(s * 2.25), 0.52)).png().toFile(dir + "ic_launcher_foreground.png");
  }
  writeFileSync(res + "values/ic_launcher_background.xml", '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#14286F</color>\n</resources>\n');
  for (const d of readdirSync(res)) if (existsSync(res + d + "/splash.png")) { const m = await sharp(res + d + "/splash.png").metadata(), s = Math.round(Math.min(m.width, m.height) * 0.34); const buf = await sharp({ create: { width: m.width, height: m.height, channels: 3, background: "#0f2191" } }).composite([{ input: await bare(s, 1) }]).png().toBuffer(); writeFileSync(res + d + "/splash.png", buf); }
}

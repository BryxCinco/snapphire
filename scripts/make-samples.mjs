// Draws the sample screenshots that ship with the app. Every name, number and
// brand in them is invented, so they are safe to show in a store listing.
import sharp from "sharp";
import QRCode from "qrcode";
import { mkdirSync } from "node:fs";
const out = process.argv[2] ?? "public/samples";
mkdirSync(out, { recursive: true });
const W = 780, H = 1500;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const t = (x, y, s, { z = 30, f = "#1b2130", w = 400, a = "start", ff = "Segoe UI, Arial" } = {}) =>
  `<text x="${x}" y="${y}" font-family="${ff}" font-size="${z}" font-weight="${w}" fill="${f}" text-anchor="${a}" xml:space="preserve">${esc(s)}</text>`;
const r = (x, y, w, h, f, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const status = (f = "#1b2130") => t(48, 58, "9:41", { z: 28, w: 600, f }) + r(676, 36, 52, 24, f, 7);
const row = (y, k, v) => t(90, y, k, { z: 27, f: "#68708a" }) + t(690, y, v, { z: 27, w: 600, a: "end" });
const mono = { ff: "Consolas, monospace" };
const save = (name, body, bg, w = W, h = H) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${r(0, 0, w, h, bg)}${body}</svg>`))
    .webp({ quality: 88 }).toFile(`${out}/${name}.webp`);
const qr = async (text, x, y, size) => {
  const m = QRCode.create(text, { errorCorrectionLevel: "M" }).modules, c = size / m.size;
  let p = "";
  for (let i = 0; i < m.size; i++) for (let j = 0; j < m.size; j++) if (m.get(i, j)) p += `M${x + j * c} ${y + i * c}h${c}v${c}h-${c}z`;
  return `<path d="${p}" fill="#0b1020"/>`;
};

await save("payment", status("#fff") + t(390, 170, "Bayani Pay", { z: 44, w: 700, f: "#fff", a: "middle" }) +
  r(48, 240, 684, 900, "#fff", 36) + `<circle cx="390" cy="350" r="52" fill="#0d9f6e"/><path d="M366 350l17 18 33-36" stroke="#fff" stroke-width="10" fill="none"/>` +
  t(390, 460, "Sent successfully", { z: 36, w: 600, a: "middle" }) + t(390, 560, "PHP 1,250.00", { z: 66, w: 700, a: "middle" }) +
  row(670, "Sent to", "Maria Santos") + row(735, "Mobile number", "0917 555 0134") + row(800, "Amount", "PHP 1,250.00") + row(865, "Fee", "PHP 0.00") +
  row(930, "Ref No.", "3021 884 517902") + row(995, "Date", "Dec 12, 2026 7:42 PM") + r(90, 1050, 600, 2, "#e4e7f0") + t(390, 1100, "Keep this for your records", { z: 25, f: "#68708a", a: "middle" }), "#1463d8");

const items = [["2 Pandesal pack", "96.00"], ["1 Barako coffee 250g", "215.00"], ["3 Fresh milk 1L", "294.00"], ["1 Calamansi 500g", "62.00"], ["1 Dish soap", "78.50"]];
await save("receipt", r(90, 50, 600, 1400, "#fff") + t(390, 150, "ALING NENA GROCERY", { z: 38, w: 700, a: "middle", ...mono }) + t(390, 195, "118 Mabini Street, Quezon City", { z: 24, a: "middle", ...mono }) +
  t(390, 230, "OFFICIAL RECEIPT", { z: 26, a: "middle", ...mono }) + t(130, 310, "OR No. 0048213", { z: 26, ...mono }) + t(130, 350, "12/14/2026 10:22 AM", { z: 26, ...mono }) +
  items.map(([a, b], i) => t(130, 450 + i * 60, a, { z: 28, ...mono }) + t(650, 450 + i * 60, b, { z: 28, a: "end", ...mono })).join("") +
  [["Subtotal", "745.50"], ["VAT 12%", "79.88"], ["TOTAL", "745.50"], ["CASH", "1,000.00"], ["CHANGE", "254.50"]].map(([a, b], i) => t(130, 830 + i * 62, a, { z: i === 2 ? 38 : 28, w: i === 2 ? 700 : 400, ...mono }) + t(650, 830 + i * 62, b, { z: i === 2 ? 38 : 28, w: i === 2 ? 700 : 400, a: "end", ...mono })).join("") +
  t(390, 1240, "Thank you, come again!", { z: 28, a: "middle", ...mono }), "#8d8a86");

await save("wifi", t(390, 230, "Guest Wi-Fi", { z: 74, w: 700, a: "middle", f: "#143b2e" }) + r(150, 310, 480, 480, "#fff", 28) + (await qr("WIFI:T:WPA;S:Kapehan Guest;P:kape-muna-2026;;", 185, 345, 410)) +
  t(390, 900, "Network: Kapehan Guest", { z: 42, w: 600, a: "middle", f: "#143b2e" }) + t(390, 970, "Password: kape-muna-2026", { z: 42, w: 600, a: "middle", f: "#143b2e" }) + t(390, 1080, "Scan the code or type it in", { z: 30, a: "middle", f: "#3c6657" }), "#cfe9dc", 780, 1200);

const msgs = [[0, "Uy, tuloy ba tayo bukas?"], [1, "Oo naman! 10am sa sakayan"], [0, "Sige, dala ako ng snacks"], [1, "Ako na sa drinks"], [0, "May payong ka? Baka umulan"], [1, "Meron, dalawa pa hahaha"], [0, "Perfect. See you!"], [1, "See you! Ingat"]];
await save("chat", status() + r(0, 90, W, 110, "#fff") + `<circle cx="100" cy="145" r="36" fill="#f29b7f"/>` + t(156, 140, "Jessa", { z: 34, w: 600 }) + t(156, 176, "Active now", { z: 23, f: "#0d8f63" }) +
  msgs.map(([me, s], i) => { const w = s.length * 15 + 64, x = me ? W - 40 - w : 40, y = 250 + i * 118; return r(x, y, w, 78, me ? "#6b4ff0" : "#fff", 39) + t(x + 32, y + 50, s, { z: 30, f: me ? "#fff" : "#1b2130" }); }).join("") +
  r(40, 1370, 700, 80, "#fff", 40) + t(80, 1421, "Message", { z: 28, f: "#7a8299" }), "#eceef6");

const code = ["import { useState } from 'react'", "", "export function Counter() {", "  const [count, setCount] = useState(0)", "", "  function add() {", "    setCount(count + 1)", "  }", "", "  return (", "    <button onClick={add}>", "      Clicked {count} times", "    </button>", "  )", "}", "", "$ npm run dev", "TypeError: count is not a function", "    at Counter (Counter.tsx:7:14)"];
await save("code", r(0, 0, 1200, 64, "#232a3d") + `<circle cx="36" cy="32" r="10" fill="#f26b5e"/><circle cx="68" cy="32" r="10" fill="#f4bf4f"/><circle cx="100" cy="32" r="10" fill="#5fc454"/>` + t(600, 41, "Counter.tsx", { z: 24, f: "#aeb8d6", a: "middle" }) +
  code.map((s, i) => t(40, 130 + i * 42, String(i + 1).padStart(2), { z: 26, f: "#56617f", ...mono }) + t(110, 130 + i * 42, s, { z: 26, f: i > 16 ? "#ff8f86" : /import|export|return|const|function/.test(s) ? "#8fb4ff" : "#dfe6fb", ...mono })).join(""), "#171c2b", 1200, 950);

await save("boarding", status() + r(40, 130, 700, 1000, "#fff", 36) + r(40, 130, 700, 130, "#e2543b", 36) + r(40, 200, 700, 60, "#e2543b") + t(90, 215, "Amihan Air", { z: 42, w: 700, f: "#fff" }) + t(690, 213, "Boarding pass", { z: 30, f: "#fff", a: "end" }) +
  t(90, 390, "MNL", { z: 92, w: 700 }) + t(690, 390, "CEB", { z: 92, w: 700, a: "end" }) + t(390, 375, "to", { z: 34, a: "middle", f: "#68708a" }) + t(90, 435, "Manila", { z: 28, f: "#68708a" }) + t(690, 435, "Cebu", { z: 28, f: "#68708a", a: "end" }) +
  row(530, "Passenger", "Reyes / Paolo") + row(590, "Flight", "AM 562") + row(650, "Date", "Jan 18, 2027") + row(710, "Boarding time", "06:35") + row(770, "Gate", "14") + row(830, "Seat", "12A") + row(890, "Booking reference", "K7QX2M") +
  Array.from({ length: 70 }, (_, i) => r(100 + i * 8.3, 940, [2, 4, 6, 3][(i * 7) % 4], 130, "#0b1020")).join(""), "#f0f1f6", 780, 1200);

const para = ["Meeting notes", "", "Barangay library project", "Tuesday, December 8, 2026", "", "1. Shelves arrive on Friday. Ana will receive", "   the delivery at the covered court.", "2. We still need 40 children's books. Ben is", "   asking the public school for donations.", "3. Opening day moves to January 16 so the", "   paint can dry.", "", "Next steps", "- Print the borrower forms", "- Confirm the volunteers for week one", "- Send the invitation letter to the captain", "", "Questions: hello@aklatan.example"];
await save("notes", status() + para.map((s, i) => t(60, 190 + i * 62, s, { z: i === 0 ? 54 : i === 2 || i === 12 ? 34 : 31, w: i === 0 || i === 2 || i === 12 ? 700 : 400 })).join(""), "#ffffff");

await save("shop", status() + r(0, 90, W, 700, "#f5dccb") + `<path d="M170 610c40-30 60-150 100-190 60 60 130 70 190 90 70 24 150 30 160 90 4 30-10 50-40 50H200c-40 0-50-20-30-40z" fill="#d6452f"/><path d="M165 650h460v26c0 14-10 20-24 20H190c-16 0-25-8-25-22z" fill="#fff"/>` +
  t(48, 870, "Lakad canvas sneakers", { z: 42, w: 700 }) + t(48, 935, "PHP 1,899.00", { z: 44, w: 700, f: "#c23a25" }) + t(48, 990, "4.8 stars, 312 reviews", { z: 27, f: "#68708a" }) + t(48, 1070, "Size", { z: 30, w: 600 }) +
  [7, 8, 9, 10, 11].map((n, i) => r(48 + i * 112, 1095, 92, 78, i === 2 ? "#1b2130" : "#eceef6", 16) + t(94 + i * 112, 1145, n, { z: 30, w: 600, a: "middle", f: i === 2 ? "#fff" : "#1b2130" })).join("") +
  t(48, 1240, "Free shipping over PHP 999", { z: 27, f: "#0d8f63" }) + r(48, 1330, 330, 96, "#eceef6", 48) + t(213, 1390, "Add to cart", { z: 31, w: 600, a: "middle" }) + r(400, 1330, 332, 96, "#c23a25", 48) + t(566, 1390, "Buy now", { z: 31, w: 600, a: "middle", f: "#fff" }), "#ffffff");

await save("concert", r(40, 60, 700, 1080, "#fff4e6", 30) + r(40, 60, 700, 520, "#5a1d8c", 30) + r(40, 400, 700, 180, "#5a1d8c") + [120, 210, 300, 390, 480, 570, 660].map((x, i) => '<path d="M' + x + ' 60L' + (x - 90 + i * 30) + ' 580" stroke="#ff9ad5" stroke-width="' + (6 + (i % 3) * 5) + '" opacity=".45"/>').join("") + '<path d="M300 520c0-70 30-90 30-150a60 60 0 01120 0c0 60 30 80 30 150z" fill="#1c0630"/><circle cx="390" cy="270" r="46" fill="#1c0630"/>' +
  t(390, 670, "Himig ng Tag-init", { z: 58, w: 700, a: "middle", f: "#5a1d8c" }) + t(390, 725, "Live concert ticket", { z: 32, a: "middle", f: "#68505f" }) + row(810, "Event date", "Mar 20, 2027") + row(868, "Doors open", "6:00 PM") + row(926, "Venue", "Dalampasigan Arena") + row(984, "Section", "Lower Box B") + row(1042, "Admit", "One") +
  Array.from({ length: 70 }, (_, i) => r(100 + i * 8.3, 1070, [2, 4, 6, 3][(i * 5) % 4], 50, "#1b2130")).join(""), "#ffb35c", 780, 1200);

await save("game", r(0, 0, 1400, 700, "#6fc6ff") + '<g fill="#fff"><ellipse cx="250" cy="150" rx="90" ry="30"/><ellipse cx="300" cy="130" rx="60" ry="34"/><ellipse cx="980" cy="110" rx="110" ry="32"/></g><path d="M0 520q200-180 420-30t420-60 560 20v250H0z" fill="#4fae5a"/>' +
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => r(i * 140, 590, 138, 110, "#8a5a34", 6) + r(i * 140, 580, 138, 26, "#57c15f", 6)).join("") + [430, 500, 570].map((x) => r(x, 370, 66, 66, "#d9903d", 8) + r(x + 10, 380, 46, 46, "#f2b45f", 6)).join("") + [640, 710, 780].map((x) => '<circle cx="' + x + '" cy="330" r="22" fill="#ffd43b" stroke="#c9900c" stroke-width="6"/>').join("") +
  r(280, 490, 64, 90, "#e2543b", 18) + '<circle cx="312" cy="470" r="38" fill="#ffd9b3"/><path d="M272 462a40 40 0 0180 0h18v10h-98z" fill="#b3281a"/>' + '<path d="M900 580c0-70 110-70 110 0z" fill="#7a3fd1"/><circle cx="935" cy="550" r="9" fill="#fff"/><circle cx="972" cy="550" r="9" fill="#fff"/>' +
  r(30, 26, 300, 60, "#0b1748", 30) + t(60, 67, "SCORE 004250", { z: 32, w: 700, f: "#fff" }) + r(1090, 26, 280, 60, "#0b1748", 30) + t(1120, 67, "LEVEL 3   x2", { z: 32, w: 700, f: "#fff" }) + '<g fill="#fff" opacity=".6"><circle cx="110" cy="610" r="60"/><circle cx="1290" cy="610" r="60"/><circle cx="1160" cy="640" r="42"/></g>', "#6fc6ff", 1400, 700);

await save("meme", r(0, 0, 900, 900, "#f7c948") + '<path d="M0 0L450 450 900 0zM0 900l450-450 450 450z" fill="#f59f3a"/><path d="M250 800c-10-190 10-290 40-340l-20-160 110 80h140l110-80-20 160c40 60 60 150 50 340z" fill="#555c70"/><circle cx="370" cy="510" r="50" fill="#fff"/><circle cx="530" cy="510" r="50" fill="#fff"/><circle cx="370" cy="526" r="24"/><circle cx="530" cy="526" r="24"/><path d="M310 440l90 26M590 440l-90 26" stroke="#22283a" stroke-width="14" stroke-linecap="round"/><path d="M400 640q50-44 100 0" stroke="#22283a" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M430 580h40l-20 22z" fill="#ff9aa8"/>' +
  ["SABI MO LIMANG MINUTO LANG", "DALAWANG ORAS NA"].map((s, i) => '<text x="450" y="' + (i ? 860 : 110) + '" text-anchor="middle" font-family="Impact" font-size="' + (i ? 92 : 70) + '" fill="#fff" stroke="#000" stroke-width="10" paint-order="stroke">' + s + "</text>").join(""), "#f7c948", 900, 900);

const recipe = ["Adobo recipe", "", "Ingredients", "1 kilo chicken or pork", "1/2 cup soy sauce", "1/3 cup cane vinegar", "1 head garlic, crushed", "3 dried bay leaves", "1 teaspoon whole peppercorns", "", "Steps", "1. Marinate the meat in soy sauce and garlic", "   for at least thirty minutes.", "2. Brown the meat, then pour in the marinade", "   with one cup of water.", "3. Add vinegar, bay leaves and peppercorns.", "   Simmer until tender. Do not stir yet.", "4. Reduce the sauce and serve with rice."];
await save("recipe", status() + recipe.map((s, i) => t(60, 190 + i * 66, s, { z: i === 0 ? 56 : i === 2 || i === 10 ? 36 : 31, w: i === 0 || i === 2 || i === 10 ? 700 : 400 })).join(""), "#fffbe8");

await save("paluwagan", status() + r(0, 90, W, 110, "#fff") + '<circle cx="100" cy="145" r="36" fill="#58b98c"/>' + t(156, 140, "Barkada trip", { z: 34, w: 600 }) + t(156, 176, "6 members", { z: 23, f: "#68708a" }) +
  [[0, "Guys, La Union sa Sabado?"], [0, "G ako! Sino may kotse"], [1, "Ako na magda-drive"], [0, "Magkano ambagan?"], [1, "Tig 800, kasama gas at toll"], [0, "Sulit! Dala ako ng speaker"], [1, "5am alis, walang late ha"], [0, "Hahaha si Migs yan"]].map(([me, s], i) => { const w = s.length * 15.5 + 64, x = me ? W - 40 - w : 40, y = 250 + i * 118; return r(x, y, w, 78, me ? "#0f8f6b" : "#fff", 39) + t(x + 32, y + 50, s, { z: 30, f: me ? "#fff" : "#1b2130" }); }).join("") + r(40, 1370, 700, 80, "#fff", 40) + t(80, 1421, "Message", { z: 28, f: "#7a8299" }), "#e6f1ec");

console.log("samples written to", out);

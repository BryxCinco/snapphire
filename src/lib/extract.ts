import type { Details } from "./types.ts";

const first = (text: string, ...res: RegExp[]) => {
  for (const re of res) { const m = text.match(re); if (m?.[1]?.trim()) return m[1].trim(); }
  return undefined;
};
const all = (text: string, re: RegExp) => [...new Set([...text.matchAll(re)].map((m) => m[0].trim()))].slice(0, 10);

const MONEY = String.raw`(?:PHP|Php|₱|P|\$|USD)?\s?(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})`;
const DATE = /((?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})(?:[ ,]+\d{1,2}:\d{2}\s?(?:[AP]M)?)?)/i;
const PROVIDERS = /\b(GCash|Maya|PayMaya|BPI|BDO|UnionBank|Metrobank|Landbank|RCBC|Security Bank|GoTyme|SeaBank|MariBank|ShopeePay|GrabPay|PayPal|InstaPay|PESONet|Wise|[A-Z][a-z]+ Pay)\b/;

/** WIFI:T:WPA;S:name;P:secret;; with backslash escapes. */
export function parseWifiQr(payload: string): Details["wifi"] {
  if (!/^WIFI:/i.test(payload)) return undefined;
  const f: Record<string, string> = {};
  for (const m of payload.slice(5).matchAll(/([A-Z]):((?:\\.|[^;\\])*);/gi)) f[m[1].toUpperCase()] = m[2].replace(/\\(.)/g, "$1");
  if (!f.S) return undefined;
  return { network: f.S, password: f.P || undefined, security: f.T && f.T.toLowerCase() !== "nopass" ? f.T : undefined };
}

export const isPayment = (t: string) =>
  /\b(sent (successfully|to|via)|successfully (sent|paid)|payment (successful|received|sent)|transfer(red)? (successful|to|complete)|you (sent|paid|have received)|transaction (successful|details)|cash in|amount (sent|paid|due))\b/i.test(t);

/** Reads useful details out of recognised text. Only returns what is really there. */
export function extract(text: string, qr?: string | null): Details {
  const d: Details = {};
  const t = text.replace(/[ \t]+/g, " ");
  const ref = first(t, /\b(?:ref(?:erence)?|transaction|trace)\.?\s*(?:no|number|id|#)?\.?\s*[:#]?\s*((?=[A-Z0-9 -]*\d{4})[A-Z0-9][A-Z0-9 -]{5,24}[A-Z0-9])/i);

  // Only when the photo shows one. The app never assumes a currency.
  const currency = /\bPHP\b|₱|\bPeso/i.test(t) ? "₱" : /\bUSD\b|\$\s?\d/.test(t) ? "$" : undefined;

  const receiptish = /\b(official receipt|receipt|invoice|subtotal|sub total|change|vat|cashier)\b/i.test(t) && /\btotal\b/i.test(t);
  if (receiptish && !isPayment(t)) {
    const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
    const total = first(t, new RegExp(String.raw`(?:^|\n)\s*(?:grand\s+|amount\s+)?total(?:\s+(?:due|amount|sales))?\s*[:.]?\s*${MONEY}`, "i"));
    const stop = lines.findIndex((l) => /^(sub\s?total|total|vat|cash|change)\b/i.test(l));
    const items = lines.slice(0, stop < 0 ? 0 : stop).flatMap((l) => {
      const m = l.match(/^(.*[A-Za-z]{3}.*?)\s+(\d[\d,]*\.\d{2})$/);
      return m ? [{ name: m[1].trim(), price: m[2] }] : [];
    });
    if (total || items.length) d.receipt = {
      merchant: lines.find((l) => /[A-Za-z]{3}/.test(l)), total, currency, items: items.slice(0, 30),
      number: first(t, /\b(?:OR|SI|invoice|receipt)\s*(?:no|number|#)\.?\s*[:#]?\s*([A-Z0-9-]{4,})/i), date: first(t, DATE),
    };
  } else if (isPayment(t) || (ref && PROVIDERS.test(t))) {
    const amount = first(t, new RegExp(String.raw`\b(?:amount|total)[^\d\n]{0,20}${MONEY}`, "i"), new RegExp(String.raw`(?:PHP|Php|₱|P|\$|USD)\s?(\d[\d,]*\.\d{2})`), new RegExp(MONEY));
    if (amount || ref) d.payment = {
      amount, currency, reference: ref, provider: first(t, PROVIDERS), date: first(t, DATE),
      recipient: first(t, /\b(?:sent to|paid to|transfer to|recipient|to)\s*:?\s+([A-Z][A-Za-z.*•' -]{2,40})/),
    };
  }

  const wifi = qr ? parseWifiQr(qr) : undefined;
  if (wifi) d.wifi = wifi;
  else if (/wi-?fi|ssid|network/i.test(t)) {
    const network = first(t, /\b(?:ssid|network(?: name)?|wi-?fi(?: name)?)\s*[:=]\s*(.+)/i);
    const password = first(t, /\b(?:password|passcode|pass|pw|key)\s*[:=]\s*(\S+)/i);
    if (network) d.wifi = { network, password };
  }
  if (!d.wifi) {
    const password = first(t, /\b(?:password|passcode|pass|pw|pin)\s*[:=]\s*(\S{3,})/i);
    if (password) d.logins = [{ password, user: first(t, /\b(?:user(?:name)?|email|login|account)\s*[:=]\s*(\S+)/i) }];
  }

  if (/\b(boarding|flight|gate|seat|departure|passenger)\b/i.test(t)) {
    const number = first(t, /\b(?:flight(?:\s*(?:no|number))?\.?\s*[:#]?\s*)([A-Z0-9]{2}\s?\d{2,4})\b/i);
    const route = t.match(/(?:^|\n)\s*([A-Z]{3})\b[^A-Z\n]{0,12}\b([A-Z]{3})\b/);
    if (number || (route && /boarding|flight/i.test(t))) d.flight = {
      number, from: route?.[1], to: route?.[2], date: first(t, DATE),
      time: first(t, /\b(?:boarding(?: time)?|departure(?: time)?|departs)\s*:?\s*(\d{1,2}:\d{2}(?:\s?[AP]M)?)/i),
      gate: first(t, /\bgate\s*:?\s*([A-Z]?\d{1,3}[A-Z]?)\b/i), seat: first(t, /\bseat\s*:?\s*(\d{1,2}[A-K])\b/i),
      booking: first(t, /\b(?:booking(?: reference)?|PNR|record locator)\s*:?\s*([A-Z0-9]{6})\b/i),
    };
  }

  const emails = all(t, /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g);
  if (emails.length) d.emails = emails;
  const phones = all(t, /(?<![\d.])(?:\+63|0)\s?9\d{2}[ -]?\d{3}[ -]?\d{4}(?!\d)/g);
  if (phones.length) d.phones = phones;
  const links = all(t, /\bhttps?:\/\/[^\s<>"')]+|\bwww\.[^\s<>"')]+/gi);
  if (qr && /^https?:\/\//i.test(qr) && !links.includes(qr)) links.unshift(qr);
  if (links.length) d.links = links;
  if (qr) d.qr = qr;
  return d;
}

export function secretsOf(d: Details) {
  return [d.wifi?.password, ...(d.logins ?? []).map((l) => l.password)].filter((s): s is string => !!s && s.length >= 3);
}
export function mask(text: string, secrets: string[]) {
  return secrets.reduce((s, x) => s.split(x).join("••••••"), text);
}

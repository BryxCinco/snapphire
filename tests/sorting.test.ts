import { describe, expect, it } from "vitest";
import { BUILT_IN, OTHER, promptsFor } from "../src/lib/albums";
import { decide } from "../src/lib/decide";
import { extract, mask, parseWifiQr, secretsOf } from "../src/lib/extract";
const unit = (i: number) => Float32Array.from({ length: 3 }, (_, k) => +(k === i));
const vecs = [{ id: "animals", vectors: [unit(0)] }, { id: "food", vectors: [unit(1)] }];
describe("reading details", () => {
  it("reads a payment", () => { const d = extract("Sent successfully\nPHP 1,250.00\nSent to Maria Santos\nAmount PHP 1,250.00\nRef No. 3021 884 517902"); expect(d.payment).toMatchObject({ amount: "1,250.00", currency: "₱", reference: "3021 884 517902", recipient: "Maria Santos" }); expect(d.receipt).toBeUndefined(); });
  it("reads the total of a receipt, not the subtotal or cash", () => { const d = extract("NENA STORE\nOFFICIAL RECEIPT\nMilk 98.00\nSubtotal 98.00\nVAT 10.50\nTOTAL 108.50\nCASH 200.00\nCHANGE 91.50"); expect(d.receipt).toMatchObject({ total: "108.50", merchant: "NENA STORE", items: [{ name: "Milk", price: "98.00" }] }); });
  it("reads Wi-Fi codes with escaped characters", () => { expect(parseWifiQr("WIFI:T:WPA;S:My\\;Home;P:a\\:b;;")).toEqual({ network: "My;Home", password: "a:b", security: "WPA" }); expect(parseWifiQr("https://x.example")).toBeUndefined(); });
  it("invents nothing for ordinary text", () => { expect(extract("Uy, tuloy ba tayo bukas?\nOo naman! 10am")).toEqual({}); });
  it("hides passwords", () => { const d = extract("Username: ana\nPassword: tago-2026"); expect(mask("Password: tago-2026", secretsOf(d))).not.toContain("tago-2026"); });
});
describe("choosing an album", () => {
  it("follows the picture when there are no words", () => expect(decide(unit(0), vecs, "", {}, BUILT_IN).albumId).toBe("animals"));
  it("follows clear details over the picture", () => { const t = "Sent successfully\nAmount PHP 50.00"; expect(decide(unit(0), vecs, t, extract(t), BUILT_IN).albumId).toBe("payments"); });
  it("uses Other when it has nothing to go on", () => expect(decide(null, [], "", {}, BUILT_IN).albumId).toBe(OTHER));
  it("puts matches in an album the person made", () => { const mine = { id: "x", name: "Basketball", hint: "jersey", tone: "rose", cut: "round", builtIn: false, order: 1, prompts: promptsFor("Basketball", "jersey") } as const; expect(decide(unit(0), vecs, "New JERSEY drop", {}, [...BUILT_IN, { ...mine, prompts: [...mine.prompts] }]).albumId).toBe("x"); });
});

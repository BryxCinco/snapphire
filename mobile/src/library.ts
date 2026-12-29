import { AssetField, MediaType, Query } from "expo-media-library";
import { openDatabaseSync } from "expo-sqlite";
import { BUILT_IN } from "../../src/lib/albums.ts";
import { decide } from "../../src/lib/decide.ts";
import { extract } from "../../src/lib/extract.ts";
import vectors from "../assets/vectors.json";
import reader, { type Read } from "../modules/photo-reader";

const known = BUILT_IN.map((a) => ({ id: a.id, vectors: ((vectors.albums as Record<string, number[][]>)[a.id] ?? []).map((v) => Float32Array.from(v)) }));
const db = openDatabaseSync("snapphire.db");
// Only a pointer to each photo is kept. The photo itself stays in the gallery.
db.execSync("PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, name TEXT, modified REAL, album TEXT, score REAL, text TEXT, ms REAL)");

export type Row = { id: string; name: string; modified: number; album: string; ms: number };
export const saved = () => db.getAllSync<Row>("SELECT id, name, modified, album, ms FROM photos ORDER BY modified DESC, id");
export const forget = () => db.runSync("DELETE FROM photos");

export type Progress = { done: number; total: number; ms: number };
/** Matches the app to the gallery: drops deleted photos and sorts new or edited ones. Safe to stop at any time. */
export async function sync(onStep: (p: Progress) => void, stopped: () => boolean) {
  const t0 = Date.now(), gallery = await new Query().eq(AssetField.MEDIA_TYPE, MediaType.IMAGE).orderBy({ key: AssetField.CREATION_TIME, ascending: false }).exeForMetadata();
  const listMs = Date.now() - t0, have = new Map(saved().map((r) => [r.id, r])), here = new Set(gallery.map((g) => g.id));
  let removed = 0; for (const id of have.keys()) if (!here.has(id)) { db.runSync("DELETE FROM photos WHERE id = ?", id); removed++; }
  const todo = gallery.filter((g) => have.get(g.id)?.modified !== (g.modificationTime ?? 0));
  const loadMs = todo.length ? await reader.load() : 0, start = Date.now(), sum = { decodeMs: 0, imageMs: 0, textMs: 0, totalMs: 0 };
  let done = 0, failed = 0; onStep({ done, total: todo.length, ms: 0 });
  for (const g of todo) {
    if (stopped()) break;
    try {
      const r: Read = await reader.read(g.id), d = extract(r.text, r.qr), pick = decide(Float32Array.from(r.vector), known, r.text, d, BUILT_IN);
      for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += r[k];
      db.runSync("INSERT OR REPLACE INTO photos VALUES (?, ?, ?, ?, ?, ?, ?)", g.id, g.filename ?? "", g.modificationTime ?? 0, pick.albumId, pick.score, r.text, r.totalMs);
      console.log("SNAP photo", JSON.stringify([g.filename, pick.albumId, +pick.score.toFixed(2), Math.round(r.totalMs), r.text.length]));
    } catch (e) { failed++; console.log("SNAP fail", g.filename, String(e)); }
    onStep({ done: ++done, total: todo.length, ms: Date.now() - start });
  }
  const n = Math.max(1, done - failed), avg = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(v / n)]));
  const report = { gallery: gallery.length, listMs, removed, sorted: done - failed, failed, loadMs: Math.round(loadMs), wallMs: Date.now() - start, avg };
  console.log("SNAP report", JSON.stringify(report));
  return report;
}

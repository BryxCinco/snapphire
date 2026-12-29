import { Capacitor } from "@capacitor/core";
import { useSyncExternalStore } from "react";
import { LANES, warmText, albumVectors, draw, imageVector, knownVectors, loadReader, readQr, readText, textVectors } from "../ai/reader";
import { BUILT_IN, OTHER, promptsFor } from "./albums";
import { db, dropPhotos, putPhoto, wipe } from "./db";
import { decide, similarity, topSubjects, type AlbumVectors } from "./decide";
import { extract } from "./extract";
import { say } from "./i18n";
import type { Album, Lang, Photo } from "./types";

export type Theme = "system" | "light" | "dark";
export type Settings = { lang: Lang; theme: Theme; welcomed: boolean };
type State = {
  ready: boolean; broken: boolean; photos: Photo[]; albums: Album[]; settings: Settings;
  sorting: { total: number; done: number; startedAt: number; preparing: boolean } | null;
  adding: { total: number; done: number } | null;
  toast: { text: string; key: number; undo?: () => void } | null;
};
let state: State = {
  ready: false, broken: false, photos: [], albums: BUILT_IN, sorting: null, adding: null, toast: null,
  settings: { lang: navigator.language.match(/^(tl|fil)/i) ? "tl" : "en", theme: "system", welcomed: false },
};
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const get = () => state;
export const useStore = <T,>(pick: (s: State) => T) => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => pick(state));

let toastKey = 0, toastTimer = 0;
export function toast(text: string, undo?: () => void) {
  clearTimeout(toastTimer); set({ toast: { text, undo, key: ++toastKey } });
  toastTimer = window.setTimeout(() => set({ toast: null }), undo ? 7000 : 4000);
}
export const closeToast = () => set({ toast: null });

export async function start() {
  try {
    const d = await db;
    const [photos, custom, saved] = await Promise.all([d.getAll("photos"), d.getAll("albums"), d.get("kv", "settings")]);
    // A sort cut short by closing the app goes back to waiting.
    for (const p of photos) if (p.status === "sorting") p.status = "loose";
    set({ ready: true, photos: photos.sort((a, b) => b.addedAt - a.addedAt), albums: order([...BUILT_IN, ...custom]), settings: { ...state.settings, ...(saved as object) } });
  } catch { set({ ready: true, broken: true }); }
}
const order = (a: Album[]) => [...a].sort((x, y) => (x.id === OTHER ? 1 : y.id === OTHER ? -1 : Number(x.builtIn) - Number(y.builtIn) || x.order - y.order));

export async function saveSettings(p: Partial<Settings>) {
  const settings = { ...state.settings, ...p }; set({ settings }); await (await db).put("kv", settings, "settings");
}
async function patch(ids: string[], p: Partial<Photo>) {
  const has = new Set(ids); set({ photos: state.photos.map((x) => (has.has(x.id) ? { ...x, ...p } : x)) });
  const tx = (await db).transaction("photos", "readwrite");
  for (const x of state.photos) if (has.has(x.id)) tx.store.put(x);
  await tx.done;
}

const hashOf = async (b: Blob) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await b.arrayBuffer()))].map((x) => x.toString(16).padStart(2, "0")).join("");
export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** Photos among picked files. A picked folder also brings its subfolders and other kinds of files; hidden ones are left out. */
export const onlyPhotos = (l: Iterable<File>) => [...l].filter((f) => (f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)) && !/(^|\/)\./.test(f.webkitRelativePath || f.name));
let halt = false;
export const cancelAdd = () => { halt = true; };
export async function addFiles(list: File[], sample = false) {
  if (!list.length || state.adding) return;
  const lang = state.settings.lang, known = new Set(state.photos.map((p) => p.hash));
  halt = false; let dupes = 0, bad = 0, full = false; const t0 = Date.now(); let added = 0;
  set({ adding: { total: list.length, done: 0 } });
  void navigator.storage?.persist?.();
  void loadReader().catch(() => {}); for (let i = 0; i < LANES; i++) void warmText(i).catch(() => {}); // get ready while photos are being added
  for (const [i, file] of list.entries()) {
    if (halt) break;
    try {
      const hash = await hashOf(file);
      if (known.has(hash)) dupes++;
      else {
        const { canvas, width, height } = await draw(file, 560, 1100);
        const thumb = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("thumb"))), "image/jpeg", 0.82));
        const p: Photo = { id: newId(), name: file.name, hash, width, height, size: file.size, addedAt: t0 - i, status: "loose", albumId: null, pinned: false, text: "", subjects: [], details: {}, vector: null, sample };
        // Copy the bytes: a File can stop working if the original is moved or deleted.
        await putPhoto(p, new Blob([await file.arrayBuffer()], { type: file.type || "image/jpeg" }), thumb);
        known.add(hash); added++; set({ photos: [...state.photos, p].sort((a, b) => b.addedAt - a.addedAt) });
      }
    } catch (e) { if ((e as DOMException)?.name === "QuotaExceededError") { full = true; break; } bad++; }
    set({ adding: { total: list.length, done: i + 1 } });
  }
  set({ adding: null });
  const parts = [added && say(lang, "addedN", added), dupes && say(lang, "dupesN", dupes), bad && say(lang, "badN", bad), full && say(lang, "storageFull")].filter(Boolean);
  if (parts.length) toast(parts.join(" "));
}
export async function addSamples() {
  const names = ["payment", "receipt", "wifi", "chat", "code", "boarding", "notes", "shop", "paris", "sunflowers", "corgi", "karekare", "beach", "concert", "cat", "game", "parrot", "icedcoffee", "meme", "boardwalk", "barbecue", "paluwagan", "yorkie", "recipe", "macaw"];
  const files = await Promise.all(names.map(async (n) => new File([await (await fetch(`/samples/${n}.webp`)).blob()], `${n}.webp`, { type: "image/webp" })));
  await addFiles(files, true);
}

let stop = false;
export const cancelSort = () => { stop = true; };
export async function sortPhotos(ids?: string[]) {
  if (state.sorting || state.adding) return;
  const lang = state.settings.lang, chosen = ids && new Set(ids);
  const queue = state.photos.filter((p) => (chosen ? chosen.has(p.id) : p.status === "loose" || p.status === "failed")).map((p) => p.id);
  if (!queue.length) return;
  stop = false; set({ sorting: { total: queue.length, done: 0, startedAt: Date.now(), preparing: true } });
  let vectors: AlbumVectors[], subjects: Awaited<ReturnType<typeof knownVectors>>["subjects"];
  try { await loadReader(); vectors = await albumVectors(state.albums); subjects = (await knownVectors()).subjects; }
  catch (e) { console.error(e); set({ sorting: null }); toast(say(lang, "readerFailed")); return; }
  const startedAt = Date.now(); let done = 0, failed = 0, at = 0;
  const show = () => set({ sorting: { total: queue.length, done, startedAt, preparing: false } });
  const lane = async (n: number) => {
    while (at < queue.length && !stop) {
      const id = queue[at++], before = state.photos.find((p) => p.id === id);
      if (!before) { done++; continue; }
      set({ photos: state.photos.map((p) => (p.id === id ? { ...p, status: "sorting" } : p)) }); show();
      try {
        const file = await fileOf(id); if (!file) throw new Error("missing file");
        const { canvas } = await draw(file, 1080, 1800);
        const small = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), "image/jpeg", 0.92));
        const [vector, text, qr] = await Promise.all([imageVector(small), readText(canvas, n), readQr(canvas)]);
        const details = extract(text, qr), now = state.photos.find((p) => p.id === id); // may have been deleted or moved meanwhile
        if (now) await patch([id], { status: "sorted", text, details, vector, subjects: topSubjects(vector, subjects), ...(now.pinned ? {} : { albumId: decide(vector, vectors, text, details, state.albums).albumId }) });
      } catch (e) { console.error(e); failed++; await patch([id], { status: before.status === "sorted" ? "sorted" : "failed" }); }
      done++; show();
    }
  };
  await Promise.all(Array.from({ length: Math.min(LANES, queue.length) }, (_, n) => lane(n)));
  set({ sorting: null });
  toast([stop && done < queue.length ? say(lang, "sortStopped", done) : say(lang, "sortedN", done - failed), failed && say(lang, "failedN", failed)].filter(Boolean).join(" "));
}

export async function movePhotos(ids: string[], albumId: string) {
  const was = state.photos.filter((p) => ids.includes(p.id));
  await patch(ids, { albumId, pinned: true, status: "sorted" });
  toast(say(state.settings.lang, "movedN", ids.length), async () => { for (const w of was) await patch([w.id], { albumId: w.albumId, pinned: w.pinned, status: w.status === "sorting" ? "loose" : w.status }); closeToast(); });
}
export async function deletePhotos(ids: string[]) {
  await dropPhotos(ids); const gone = new Set(ids); ids.forEach(forgetThumb);
  set({ photos: state.photos.filter((p) => !gone.has(p.id)) }); toast(say(state.settings.lang, "deletedN", ids.length));
}
export async function saveAlbum(a: Pick<Album, "name" | "hint" | "tone" | "cut"> & { id?: string }) {
  const old = state.albums.find((x) => x.id === a.id);
  const album: Album = { id: old?.id ?? newId(), name: a.name.trim(), hint: a.hint?.trim(), tone: a.tone, cut: a.cut, builtIn: false, order: old?.order ?? Date.now(), prompts: promptsFor(a.name, a.hint) };
  await (await db).put("albums", album); set({ albums: order([...state.albums.filter((x) => x.id !== album.id), album]) }); return album.id;
}
export async function deleteAlbum(id: string) {
  await patch(state.photos.filter((p) => p.albumId === id).map((p) => p.id), { albumId: OTHER, pinned: false });
  await (await db).delete("albums", id); set({ albums: state.albums.filter((a) => a.id !== id) }); toast(say(state.settings.lang, "albumDeleted"));
}
export async function eraseAll() {
  stop = halt = true; await wipe(); state.photos.forEach((p) => forgetThumb(p.id));
  set({ photos: [], albums: BUILT_IN, sorting: null, settings: { ...state.settings, welcomed: false } });
}

export function searchWords(q: string, photos: Photo[], albums: Album[]) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), names = new Map(albums.map((a) => [a.id, `${a.name} ${a.nameTl ?? ""}`.toLowerCase()]));
  return photos.map((p) => {
    const strong = `${p.subjects.join(" ")} ${names.get(p.albumId ?? "") ?? ""} ${Object.keys(p.details).join(" ")}`.toLowerCase(), weak = `${p.text} ${p.name} ${JSON.stringify(p.details)}`.toLowerCase();
    let s = 0; for (const w of words) { const a = strong.includes(w), b = weak.includes(w); if (!a && !b) return { p, s: 0 }; s += (a ? 2 : 0) + (b ? 1 : 0); }
    return { p, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || b.p.addedAt - a.p.addedAt).map((x) => x.p);
}
export async function searchLooks(q: string, photos: Photo[]) {
  const [v] = await textVectors([`a photo of ${q}`]);
  const s = photos.filter((p) => p.vector).map((p) => ({ p, s: similarity(p.vector!, v) * 100 })).sort((a, b) => b.s - a.s);
  return s.filter((x) => x.s > 24 && x.s > s[0].s - 2.5).slice(0, 24).map((x) => x.p);
}

const urls = new Map<string, Promise<string>>();
export const thumbUrl = (id: string) => { if (!urls.has(id)) urls.set(id, db.then((d) => d.get("thumbs", id)).then((b) => (b ? URL.createObjectURL(b) : ""))); return urls.get(id)!; };
const forgetThumb = (id: string) => { urls.get(id)?.then((u) => URL.revokeObjectURL(u)); urls.delete(id); };
export const fileOf = async (id: string) => (await db).get("files", id);

export async function makeBackup() {
  const { zip, strToU8 } = await import("fflate"); const d = await db, files: Record<string, Uint8Array> = {};
  for (const p of state.photos) { const f = await d.get("files", p.id), t = await d.get("thumbs", p.id); if (f && t) { files[`photos/${p.id}`] = new Uint8Array(await f.arrayBuffer()); files[`thumbs/${p.id}`] = new Uint8Array(await t.arrayBuffer()); } }
  const types: Record<string, string> = {}; for (const p of state.photos) types[p.id] = (await d.get("files", p.id))?.type ?? "image/jpeg";
  files["library.json"] = strToU8(JSON.stringify({ app: "snapphire", version: 1, types, albums: state.albums.filter((a) => !a.builtIn), photos: state.photos.map((p) => ({ ...p, vector: p.vector ? Array.from(p.vector, (x) => +x.toFixed(5)) : null })) }));
  const out = await new Promise<Uint8Array>((ok, no) => zip(files, { level: 0 }, (e, r) => (e ? no(e) : ok(r))));
  return new File([out as BlobPart], `snapphire-backup-${new Date().toLocaleDateString("en-CA")}.zip`, { type: "application/zip" });
}
export async function restoreBackup(file: File) {
  const { unzip, strFromU8 } = await import("fflate");
  const f = await new Promise<Record<string, Uint8Array>>(async (ok, no) => unzip(new Uint8Array(await file.arrayBuffer()), (e, r) => (e ? no(e) : ok(r))));
  const lib = JSON.parse(strFromU8(f["library.json"])); if (lib.app !== "snapphire" || lib.version !== 1) throw new Error("not a backup");
  const d = await db, have = new Set(state.photos.map((p) => p.hash)); let n = 0;
  for (const a of lib.albums as Album[]) await d.put("albums", a);
  for (const p of lib.photos) { const b = f[`photos/${p.id}`], t = f[`thumbs/${p.id}`]; if (!b || !t || have.has(p.hash)) continue; await putPhoto({ ...p, status: p.status === "sorting" ? "loose" : p.status, vector: p.vector ? Float32Array.from(p.vector) : null }, new Blob([b as BlobPart], { type: lib.types[p.id] }), new Blob([t as BlobPart], { type: "image/jpeg" })); n++; }
  await start(); return n;
}
/** Android and iOS apps: hand the file to the system share sheet. */
async function shareNative(file: File) {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
  const path = `share/${file.name.replace(/[^\w.-]+/g, "_")}`, step = 3 * 512 * 1024; // whole base64 groups, so parts join cleanly
  await Filesystem.rmdir({ path: "share", directory: Directory.Cache, recursive: true }).catch(() => {});
  for (let at = 0; at === 0 || at < file.size; at += step) {
    const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok((r.result as string).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(file.slice(at, at + step)); });
    if (at === 0) await Filesystem.writeFile({ path, data, directory: Directory.Cache, recursive: true }); else await Filesystem.appendFile({ path, data, directory: Directory.Cache });
  }
  const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
  await Share.share({ files: [uri] }).catch((e) => { if (!/cancel/i.test(String(e?.message))) throw e; });
}
export async function saveFile(file: File) {
  if (Capacitor.isNativePlatform()) return shareNative(file);
  // Phones open the share sheet; computers download.
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if ((e as Error).name !== "AbortError") throw e; } return; }
  const u = URL.createObjectURL(file), a = document.createElement("a"); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

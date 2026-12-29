import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { CUTS } from "../lib/gem";
import { albumName } from "../lib/i18n";
import { addSamples, cancelSort, deleteAlbum, deletePhotos, eraseAll, makeBackup, movePhotos, restoreBackup, saveAlbum, saveFile, saveSettings, searchLooks, searchWords, sortPhotos, toast, useStore, type Theme } from "../lib/store";
import type { Album, Cut, Photo, Tone } from "../lib/types";
import { Confirm, Empty, go, goBack, Grid, MoveSheet, Sheet, useSay } from "./bits";
import { Gem, Mark } from "./Gem";
import { Icon } from "./icons";
import { PhotoGem } from "./PhotoGem";

export function Welcome({ pick, pickDir }: { pick: () => void; pickDir?: () => void }) {
  const t = useSay(), enter = () => void saveSettings({ welcomed: true });
  return <main className="welcome"><PhotoGem />
    <div className="pitch"><p className="brand"><Mark size={92} />Snapphire</p><h1>{t("welcomeTitle")}</h1><p>{t("welcomeBody")}</p>
      <div className="row"><button className="btn light" onClick={() => { enter(); pick(); }}><Icon n="add" />{t("add")}</button>{pickDir && <button className="btn ghost desk" onClick={() => { enter(); pickDir(); }}><Icon n="move" />{t("addFolder")}</button>}<button className="btn ghost" onClick={() => { enter(); void addSamples(); }}>{t("tryIt")}</button></div>
      <p className="fine">{t("noAccount")} <a href="#/privacy">{t("privacy")}</a></p></div></main>;
}

function Tray({ loose }: { loose: number }) {
  const t = useSay(), s = useStore((x) => x.sorting), adding = useStore((x) => !!x.adding), total = useStore((x) => x.photos.length), [, tick] = useState(0);
  useEffect(() => { if (!s) return; const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, [!!s]);
  if (!s && !loose) return null;
  const left = s && s.done > 0 ? Math.max(1, Math.ceil(((Date.now() - s.startedAt) / s.done) * s.total / 1000 - (Date.now() - s.startedAt) / 1000)) : 0;
  return <section className="tray"><Mark lit={s ? s.done / s.total : (total - loose) / total} />
    <div aria-live="polite"><h2>{!s ? t("loose", loose) : s.preparing ? t("preparing") : t("sortingN", Math.min(s.done + 1, s.total), s.total)}</h2>{s && <p>{s.preparing ? t("preparingBody") : left ? t("left", left) : "\u00a0"}</p>}</div>
    {s ? <button className="btn ghost" onClick={cancelSort}>{t("stop")}</button> : <button className="btn light" disabled={adding} onClick={() => sortPhotos()}>{t("sort")}</button>}</section>;
}

function Shelf({ photos, from }: { photos: Photo[]; from: string }) {
  const t = useSay(), [sel, setSel] = useState<Set<string> | null>(null), [sheet, setSheet] = useState<"move" | "del" | null>(null), ids = [...(sel ?? [])].filter((id) => photos.some((p) => p.id === id));
  return <><div className="shelf-head">{sel ? <><h2 aria-live="polite">{t("selected", ids.length)}</h2><div className="row"><button className="btn quiet slim" disabled={!ids.length} onClick={() => setSheet("move")}>{t("move")}</button><button className="btn quiet slim red" disabled={!ids.length} onClick={() => setSheet("del")}>{t("del")}</button><button className="btn slim" onClick={() => setSel(null)}>{t("done")}</button></div></> : <><h2>{t("count", photos.length)}</h2><button className="btn quiet slim" onClick={() => setSel(new Set())}>{t("select")}</button></>}</div>
    <Grid photos={photos} from={from} selected={sel} onSelect={(id) => setSel((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; })} />
    <MoveSheet open={sheet === "move"} onClose={() => setSheet(null)} onPick={(a) => { setSel(null); void movePhotos(ids, a); }} /><Confirm open={sheet === "del"} onClose={() => setSheet(null)} title={t("deleteTitle")} body={t("deleteBody")} action={t("del")} onYes={() => { setSel(null); void deletePhotos(ids); }} /></>;
}
const useCounts = () => { const photos = useStore((s) => s.photos); return useMemo(() => { const m = new Map<string, number>(); for (const p of photos) if (p.albumId) m.set(p.albumId, (m.get(p.albumId) ?? 0) + 1); return m; }, [photos]); };
function AlbumLink({ a, n, size }: { a: Album; n: number; size: number }) { const t = useSay(); return <a className="stone" href={`#/album/${a.id}`}><Gem cut={a.cut} tone={a.tone} size={size} lit={n ? 1 : 0} /><strong>{albumName(a, t.lang)}</strong><span>{t("count", n)}</span></a>; }

export function Home({ pick, pickDir }: { pick: () => void; pickDir?: () => void }) {
  const t = useSay(), photos = useStore((s) => s.photos), albums = useStore((s) => s.albums), adding = useStore((s) => s.adding), counts = useCounts(), loose = photos.filter((p) => p.status !== "sorted").length;
  const used = albums.filter((a) => counts.get(a.id)).sort((a, b) => counts.get(b.id)! - counts.get(a.id)!);
  return <main className="page"><h1 className="sr">{t("photos")}</h1>
    {!photos.length && !adding ? <Empty title={t("emptyTitle")} body={t("emptyBody")}><div className="row center"><button className="btn" onClick={pick}><Icon n="add" />{t("add")}</button>{pickDir && <button className="btn quiet desk" onClick={pickDir}><Icon n="move" />{t("addFolder")}</button>}<button className="btn quiet" onClick={() => addSamples()}>{t("tryIt")}</button></div></Empty> : <>
      <Tray loose={loose} />{used.length > 0 && <nav className="stones strip" aria-label={t("albums")}>{used.map((a) => <AlbumLink key={a.id} a={a} n={counts.get(a.id)!} size={76} />)}</nav>}<Shelf photos={photos} from="all" /></>}</main>;
}
export function Albums() {
  const t = useSay(), albums = useStore((s) => s.albums), counts = useCounts(), [open, setOpen] = useState(false);
  return <main className="page"><header className="head"><h1>{t("albums")}</h1><button className="btn" onClick={() => setOpen(true)}><Icon n="add" />{t("newAlbum")}</button></header><div className="stones wall">{albums.map((a) => <AlbumLink key={a.id} a={a} n={counts.get(a.id) ?? 0} size={104} />)}</div><AlbumForm open={open} onClose={() => setOpen(false)} /></main>;
}
const TONES: Tone[] = ["sapphire", "sky", "teal", "green", "yellow", "amber", "peach", "rose", "plum", "violet", "slate"];
function AlbumForm({ open, onClose, album }: { open: boolean; onClose: () => void; album?: Album }) {
  const t = useSay(), albums = useStore((s) => s.albums), [name, setName] = useState(""), [hint, setHint] = useState(""), [cut, setCut] = useState<Cut>("round"), [tone, setTone] = useState<Tone>("rose"), [err, setErr] = useState("");
  useEffect(() => { if (open) { setName(album?.name ?? ""); setHint(album?.hint ?? ""); setCut(album?.cut ?? "round"); setTone(album?.tone ?? "rose"); setErr(""); } }, [open]);
  return <Sheet open={open} onClose={onClose} title={t(album ? "edit" : "newAlbum")}><form onSubmit={async (e) => { e.preventDefault(); const n = name.trim().toLowerCase(); if (!n) return setErr(t("nameNeeded")); if (albums.some((a) => a.id !== album?.id && [a.name, a.nameTl].some((x) => x?.toLowerCase() === n))) return setErr(t("nameTaken")); const id = await saveAlbum({ id: album?.id, name, hint, cut, tone }); onClose(); if (!album) go(`/album/${id}`); }}>
    <div className="preview"><Gem cut={cut} tone={tone} size={112} /></div>
    <label>{t("name")}<input value={name} maxLength={40} aria-invalid={!!err} aria-describedby="err" onChange={(e) => { setName(e.target.value); setErr(""); }} /></label>{err && <p id="err" className="warn" role="alert">{err}</p>}
    <label>{t("hint")}<input value={hint} maxLength={200} placeholder={t("hintEg")} aria-describedby="hh" onChange={(e) => setHint(e.target.value)} /></label><p id="hh" className="soft fine">{t("hintHelp")}</p>
    <fieldset><legend>{t("stone")}</legend><div className="swatches">{CUTS.map((c) => <label key={c}><input type="radio" name="cut" checked={c === cut} onChange={() => setCut(c)} aria-label={c} /><Gem cut={c} tone={tone} size={36} /></label>)}</div></fieldset>
    <fieldset><legend>{t("colour")}</legend><div className="swatches">{TONES.map((c) => <label key={c}><input type="radio" name="tone" checked={c === tone} onChange={() => setTone(c)} aria-label={c} /><Gem cut={cut} tone={c} size={36} /></label>)}</div></fieldset>
    <button className="btn wide">{t("save")}</button></form></Sheet>;
}
export function AlbumPage({ id }: { id: string }) {
  const t = useSay(), a = useStore((s) => s.albums).find((x) => x.id === id), all = useStore((s) => s.photos), photos = useMemo(() => all.filter((p) => p.albumId === id), [all, id]), [open, setOpen] = useState<"edit" | "del" | null>(null);
  useEffect(() => { if (!a) location.replace("#/albums"); }, [a]); if (!a) return null;
  return <main className="page"><header className={`album-head t-${a.tone}`}><button className="icon" onClick={() => goBack("/albums")} aria-label={t("back")}><Icon n="back" /></button><h1>{albumName(a, t.lang)}</h1><Gem cut={a.cut} tone={a.tone} size={190} />
    {!a.builtIn && <div className="row"><button className="btn quiet slim" onClick={() => setOpen("edit")}><Icon n="edit" size={18} />{t("edit")}</button><button className="btn quiet slim red" onClick={() => setOpen("del")}>{t("deleteAlbum")}</button></div>}</header>
    {photos.length ? <Shelf key={id} photos={photos} from={id} /> : <Empty title={t("noPhotosAlbum")} body={t("noPhotosAlbumBody")} />}
    <AlbumForm open={open === "edit"} onClose={() => setOpen(null)} album={a} /><Confirm open={open === "del"} onClose={() => setOpen(null)} title={t("deleteAlbum") + "?"} body={t("deleteAlbumBody")} action={t("deleteAlbum")} onYes={() => { location.replace("#/albums"); void deleteAlbum(id); }} /></main>;
}
export function Search() {
  const t = useSay(), photos = useStore((s) => s.photos), albums = useStore((s) => s.albums), [q, setQ] = useState(() => sessionStorage.getItem("q") ?? ""), dq = useDeferredValue(q.trim()), [looks, setLooks] = useState<Photo[]>([]), [busy, setBusy] = useState(false), run = useRef(0);
  const words = useMemo(() => (dq ? searchWords(dq, photos, albums) : []), [dq, photos, albums]);
  useEffect(() => { sessionStorage.setItem("q", q); const n = ++run.current; setLooks([]); if (dq.length < 3 || !photos.some((p) => p.vector)) { setBusy(false); return; } setBusy(true); const h = setTimeout(() => searchLooks(dq, photos).then((r) => n === run.current && setLooks(r), () => n === run.current && toast(t("readerFailed"))).finally(() => n === run.current && setBusy(false)), 450); return () => clearTimeout(h); }, [dq, photos]);
  const seen = new Set(words.map((p) => p.id)), extra = looks.filter((p) => !seen.has(p.id));
  return <main className="page"><h1 className="sr">{t("search")}</h1><label className="search"><Icon n="search" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchHint")} aria-label={t("search")} enterKeyHint="search" autoComplete="off" /></label>
    {!dq ? <p className="soft lead">{t("searchBody")}</p> : <>{words.length > 0 && <><div className="shelf-head"><h2>{t("count", words.length)}</h2></div><Grid photos={words} from="all" /></>}{extra.length > 0 && <><div className="shelf-head"><h2>{t("looksLike")}</h2></div><Grid photos={extra} from="all" /></>}
      {busy && <p className="soft lead" role="status">{t("looking")}</p>}{!busy && !words.length && !extra.length && <Empty title={t("searchEmpty")} body={t("searchEmptyBody")} />}</>}</main>;
}
export function Settings() {
  const t = useSay(), s = useStore((x) => x.settings), n = useStore((x) => x.photos.length), sorting = useStore((x) => x.sorting), [erase, setErase] = useState(false), [busy, setBusy] = useState(false), file = useRef<HTMLInputElement>(null);
  const Choice = <V extends string>({ label, value, set, opts }: { label: string; value: V; set: (v: V) => void; opts: [V, string][] }) => <fieldset className="choice"><legend>{label}</legend><div>{opts.map(([v, l]) => <label key={v}><input type="radio" name={label} checked={v === value} onChange={() => set(v)} /><span>{l}</span></label>)}</div></fieldset>;
  return <main className="page narrow"><header className="head"><h1>{t("settings")}</h1></header>
    {Choice({ label: t("language"), value: s.lang, set: (lang) => void saveSettings({ lang }), opts: [["en", "English"], ["tl", "Tagalog"]] })}{Choice<Theme>({ label: t("look"), value: s.theme, set: (theme) => void saveSettings({ theme }), opts: [["system", t("system")], ["light", t("light")], ["dark", t("dark")]] })}
    <section className="lines"><h2>{t("library")}</h2>
      <button disabled={!n || busy || !!sorting} onClick={async () => { setBusy(true); try { await saveFile(await makeBackup()); toast(t("backupReady")); } catch { toast(t("backupFailed")); } setBusy(false); }}><strong>{t("backup")}</strong><span>{t("backupBody")}</span></button>
      <button disabled={busy || !!sorting} onClick={() => file.current?.click()}><strong>{t("restore")}</strong><span>{t("restoreBody")}</span></button><button className="red" onClick={() => setErase(true)}><strong>{t("erase")}</strong><span>{t("eraseBody")}</span></button></section>
    <input ref={file} hidden type="file" accept=".zip,application/zip" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); try { toast(t("restoredN", await restoreBackup(f))); } catch { toast(t("restoreFailed")); } setBusy(false); }} />
    <section className="lines"><h2>{t("about")}</h2><a href="#/privacy"><strong>{t("privacy")}</strong></a><a href="#/terms"><strong>{t("terms")}</strong></a><a href="#/licenses"><strong>{t("licenses")}</strong></a><a href="https://github.com/BryxCinco" target="_blank" rel="noreferrer"><strong>{t("support")}</strong></a></section><p className="soft fine">Snapphire, {t("version").toLowerCase()} 1.0.0</p>
    <Confirm open={erase} onClose={() => setErase(false)} title={t("eraseTitle")} body={t("eraseWarn")} action={t("erase")} onYes={async () => { await eraseAll(); go("/"); toast(t("erased")); }} /></main>;
}
const DOCS: Record<string, [string, string][]> = {
  privacy: [["In short", "Snapphire has no accounts, ads, analytics or tracking. Your photos, and everything read from them, stay on your device. We can’t see them."], ["What is stored", "The photos you add, small previews, the text and details found in them, your albums and your settings. All of it is kept in Snapphire’s own storage on this device."], ["How photos are read", "Text recognition and sorting run on your device. Photos are never uploaded. The reader’s files are downloaded with the app, and that download contains none of your data. Like any web host, the server that delivers the web version receives your IP address when the page loads."], ["Photos you choose", "Snapphire only receives the photos and folders you pick, paste or drop. It doesn’t browse the rest of your gallery."], ["Sharing and backups", "Nothing is shared unless you use Save or share, or save a backup. A backup is a plain file that anyone who has it can open, so keep it somewhere safe."], ["Deleting your data", "Delete a photo at any time, or use Settings, then Erase everything. Removing the app or clearing the browser’s site data also deletes your library."], ["Children", "Snapphire doesn’t collect personal information from anyone, including children."], ["Questions", "Contact the developer at github.com/BryxCinco. Last updated December 29, 2026."]],
  terms: [["Using Snapphire", "You may use Snapphire to organize photos you own or have permission to keep. Don’t use it to break the law."], ["Check important details", "Sorting and text recognition can be wrong. Check amounts, reference numbers, flight times and passwords against the original photo before you rely on them."], ["Keep a backup", "Your library exists only on your device. If the device is lost or the app is removed, it can’t be recovered without a backup you made."], ["No warranty", "Snapphire is provided as it is. As far as the law allows, the developer isn’t responsible for lost photos or for decisions based on what the app reads."]],
  licenses: [["CLIP image model", "MIT License. Copyright (c) 2021 OpenAI."], ["Transformers.js", "Apache License 2.0. Hugging Face."], ["ONNX Runtime", "MIT License. Microsoft Corporation."], ["Tesseract and Tesseract.js", "Apache License 2.0."], ["jsQR", "Apache License 2.0. Cozmo."], ["React", "MIT License. Meta Platforms, Inc. and affiliates."], ["fflate and idb", "MIT License (fflate, Arjun Barrett) and ISC License (idb, Jake Archibald)."], ["Sample photos", "Public domain (CC0 1.0). Photographers include roland, iezalel7williams, Lottie’s pets & stuff, Bernard Spragg and D Coetzee."], ["Capacitor", "MIT License. Drifty Co."], ["Gabarito typeface", "SIL Open Font License 1.1. The Gabarito Project Authors."]],
};
export function Doc({ id }: { id: "privacy" | "terms" | "licenses" }) { const t = useSay(); return <main className="page narrow doc" lang="en"><button className="icon" onClick={() => goBack("/settings")} aria-label={t("back")}><Icon n="back" /></button><h1>{t(id)}</h1>{DOCS[id].map(([h, b]) => <section key={h}><h2>{h}</h2><p>{b}</p></section>)}</main>; }

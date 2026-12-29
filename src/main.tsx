import "@fontsource-variable/gabarito";
import "./style.css";
import { Capacitor } from "@capacitor/core";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { albumName } from "./lib/i18n";
import { addFiles, cancelAdd, closeToast, onlyPhotos, saveSettings, start, toast, useStore } from "./lib/store";
import { Empty, goBack, useRoute, useSay } from "./ui/bits";
import { Gem, Mark } from "./ui/Gem";
import { Icon, type IconName } from "./ui/icons";
import { AlbumPage, Albums, Doc, Home, Search, Settings, Welcome } from "./ui/pages";
import { PhotoPage } from "./ui/photo";

const newestFirst = (l: Iterable<File>) => [...l].sort((a, b) => b.lastModified - a.lastModified);
const canPickFolder = !Capacitor.isNativePlatform() && "webkitdirectory" in HTMLInputElement.prototype;

function App() {
  const t = useSay(), route = useRoute(), s = useStore((x) => x), file = useRef<HTMLInputElement>(null), dir = useRef<HTMLInputElement>(null), [drag, setDrag] = useState(false), [path, from = "all"] = route.split("?"), [, page = "", id = ""] = path.split("/");
  const pick = () => file.current?.click(), pickDir = canPickFolder ? () => dir.current?.click() : undefined, add = (l?: Iterable<File> | null) => { const f = onlyPhotos(l ?? []); if (f.length) { if (!s.settings.welcomed) void saveSettings({ welcomed: true }); void addFiles(f); } };
  useEffect(() => { const r = document.documentElement; r.lang = s.settings.lang === "tl" ? "fil" : "en"; if (s.settings.theme === "system") delete r.dataset.theme; else r.dataset.theme = s.settings.theme; }, [s.settings]);
  const first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return; } sessionStorage.setItem("moved", "1"); scrollTo(0, 0); }, [path]);
  useEffect(() => { const p = (e: ClipboardEvent) => add(e.clipboardData?.files); addEventListener("paste", p); return () => removeEventListener("paste", p); });
  if (!s.ready) return null;
  if (s.broken) return <main className="page"><Empty title={t("brokenTitle")} body={t("brokenBody")} /></main>;
  const doc = page === "privacy" || page === "terms" || page === "licenses", welcome = !s.settings.welcomed && !doc, counts = (x: string) => s.photos.filter((p) => p.albumId === x).length;
  const tabs: [string, IconName, "photos" | "albums" | "search" | "settings"][] = [["", "photos", "photos"], ["albums", "albums", "albums"], ["search", "search", "search"], ["settings", "settings", "settings"]];
  const here = page === "album" ? "albums" : page === "photo" || doc ? "-" : page, Tab = ([to, icon, k]: (typeof tabs)[number]) => <a key={k} href={`#/${to}`} aria-current={here === to ? "page" : undefined}><Icon n={icon} /><span>{t(k)}</span></a>;
  return <div className={welcome || page === "photo" ? "app bare" : "app"} onDragOver={(e) => { e.preventDefault(); if (e.dataTransfer.types.includes("Files")) setDrag(true); }} onDragLeave={(e) => { if (!e.relatedTarget) setDrag(false); }} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
    {!welcome && page !== "photo" && <><aside className="rail"><a className="brand" href="#/"><Mark size={64} />Snapphire</a><button className="btn" onClick={pick}><Icon n="add" />{t("add")}</button>{pickDir && <button className="btn quiet" onClick={pickDir}><Icon n="move" />{t("addFolder")}</button>}<nav>{tabs.map(Tab)}</nav><nav className="rail-albums" aria-label={t("albums")}>{s.albums.filter((a) => counts(a.id)).map((a) => <a key={a.id} href={`#/album/${a.id}`} aria-current={id === a.id ? "page" : undefined}><Gem cut={a.cut} tone={a.tone} size={24} /><span>{albumName(a, t.lang)}</span><small>{counts(a.id)}</small></a>)}</nav></aside><header className="topbar"><a className="brand" href="#/"><Mark size={56} />Snapphire</a></header></>}
    {welcome ? <Welcome pick={pick} pickDir={pickDir} /> : page === "albums" ? <Albums /> : page === "album" ? <AlbumPage id={id} /> : page === "photo" ? <PhotoPage id={id} from={from} /> : page === "search" ? <Search /> : page === "settings" ? <Settings /> : doc ? <Doc id={page as "privacy"} /> : <Home pick={pick} pickDir={pickDir} />}
    {!welcome && page !== "photo" && <nav className="tabs">{tabs.slice(0, 2).map(Tab)}<button className="plus" onClick={pick} aria-label={t("add")}><Icon n="add" size={26} /></button>{tabs.slice(2).map(Tab)}</nav>}
    <input ref={file} hidden type="file" accept="image/*,.heic,.heif" multiple onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
    {pickDir && <input ref={dir} hidden type="file" multiple {...{ webkitdirectory: "" }} onChange={(e) => { const l = e.target.files; if (l?.length && !onlyPhotos(l).length) toast(t("noneInFolder")); else add(l && newestFirst(l)); e.target.value = ""; }} />}
    {drag && <div className="drop">{t("drop")}</div>}
    <div className="toasts" role="status">{s.adding ? <div className="toast">{t("addingN", s.adding.done, s.adding.total)}<button onClick={cancelAdd}>{t("stop")}</button></div> : s.toast && <div className="toast" key={s.toast.key}><span>{s.toast.text}</span>{s.toast.undo && <button onClick={s.toast.undo}>{t("undo")}</button>}<button onClick={closeToast} aria-label={t("close")}><Icon n="close" size={18} /></button></div>}</div>
  </div>;
}
void start();
createRoot(document.getElementById("root")!).render(<App />);
// The installed apps already carry every file, so only the web version keeps an offline copy.
if (Capacitor.isNativePlatform()) void import("@capacitor/app").then(({ App: Native }) => Native.addListener("backButton", () => {
  const sheet = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (sheet) sheet.close(); else if ((location.hash.slice(1) || "/") === "/") void Native.minimizeApp(); else goBack();
}));
else if (import.meta.env.PROD && "serviceWorker" in navigator) addEventListener("load", () => void navigator.serviceWorker.register("/sw.js"));

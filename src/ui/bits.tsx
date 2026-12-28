import { useEffect, useRef, useState, type ReactNode } from "react";
import { albumName, caption, say, type Key } from "../lib/i18n";
import { thumbUrl, useStore } from "../lib/store";
import type { Photo } from "../lib/types";
import { Gem, Mark } from "./Gem";
import { Icon } from "./icons";

export const useSay = () => { const lang = useStore((s) => s.settings.lang); return Object.assign((k: Key, ...a: number[]) => (say as any)(lang, k, ...a) as string, { lang }); };
export const go = (path: string) => { location.hash = path; };
export function useRoute() { const read = () => location.hash.slice(1) || "/"; const [r, set] = useState(read); useEffect(() => { const f = () => set(read()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []); return r; }
/** Goes back inside the app, or to a safe place when the page was opened directly. */
export const goBack = (fallback = "/") => { if (history.length > 1 && sessionStorage.getItem("moved")) history.back(); else go(fallback); };

export function Sheet({ open, onClose, title, children, small }: { open: boolean; onClose: () => void; title: string; children: ReactNode; small?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), t = useSay();
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} className={small ? "sheet small" : "sheet"} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
    {open && <div className="sheet-in"><header><h2>{title}</h2><button className="icon" onClick={onClose} aria-label={t("close")}><Icon n="close" /></button></header>{children}</div>}
  </dialog>;
}
export function Confirm({ open, onClose, title, body, action, onYes }: { open: boolean; onClose: () => void; title: string; body: string; action: string; onYes: () => void }) {
  const t = useSay();
  return <Sheet small open={open} onClose={onClose} title={title}><p className="soft">{body}</p><div className="row end"><button className="btn quiet" onClick={onClose}>{t("cancel")}</button><button className="btn danger" onClick={() => { onClose(); onYes(); }}>{action}</button></div></Sheet>;
}
export function MoveSheet({ open, onClose, onPick, current }: { open: boolean; onClose: () => void; onPick: (id: string) => void; current?: string | null }) {
  const t = useSay(), albums = useStore((s) => s.albums);
  return <Sheet open={open} onClose={onClose} title={t("moveTo")}><ul className="pick">{albums.map((a) => <li key={a.id}><button aria-pressed={a.id === current} onClick={() => { onClose(); if (a.id !== current) onPick(a.id); }}><Gem cut={a.cut} tone={a.tone} size={36} /><span>{albumName(a, t.lang)}</span>{a.id === current && <Icon n="check" />}</button></li>)}</ul></Sheet>;
}
export function Thumb({ p }: { p: Photo }) { const [u, set] = useState(""); useEffect(() => { let on = true; void thumbUrl(p.id).then((x) => on && set(x)); return () => { on = false; }; }, [p.id]); return u ? <img src={u} alt="" decoding="async" /> : null; }

export function Grid({ photos, from, selected, onSelect }: { photos: Photo[]; from: string; selected?: Set<string> | null; onSelect?: (id: string) => void }) {
  const t = useSay(), albums = useStore((s) => s.albums), [max, setMax] = useState(90), end = useRef<HTMLDivElement>(null);
  useEffect(() => { const io = new IntersectionObserver((e) => e[0].isIntersecting && setMax((m) => m + 90), { rootMargin: "900px" }); if (end.current) io.observe(end.current); return () => io.disconnect(); }, [max < photos.length]);
  return <><ul className="grid">{photos.slice(0, max).map((p) => {
    const a = albums.find((x) => x.id === p.albumId), r = Math.min(1.9, Math.max(0.62, p.width / p.height)), label = `${caption(p, a, t.lang)}${a ? `, ${albumName(a, t.lang)}` : `, ${t("notSorted")}`}`, on = selected?.has(p.id);
    return <li key={p.id} style={{ "--r": r } as React.CSSProperties} className={p.status}>
      <button className="shot" aria-label={label} aria-pressed={selected ? !!on : undefined} onClick={() => selected ? onSelect?.(p.id) : go(`/photo/${p.id}?${from}`)}><Thumb p={p} />{selected && <span className="tick">{on && <Icon n="check" size={16} />}</span>}</button>
    </li>; })}<li className="fill" aria-hidden="true" /></ul>{max < photos.length && <div ref={end} />}</>;
}
export function Empty({ title, body, children }: { title: string; body: string; children?: ReactNode }) { return <div className="empty"><Mark size={132} lit={0} /><h2>{title}</h2><p>{body}</p>{children}</div>; }

import { useEffect, useMemo, useState } from "react";
import { mask, secretsOf } from "../lib/extract";
import { albumName, caption, money } from "../lib/i18n";
import { deletePhotos, fileOf, movePhotos, saveFile, sortPhotos, toast, useStore } from "../lib/store";
import type { Details } from "../lib/types";
import { Confirm, Empty, goBack, MoveSheet, useSay } from "./bits";
import { Gem } from "./Gem";
import { Icon } from "./icons";

function Row({ k, v, secret }: { k: string; v?: string; secret?: boolean }) {
  const t = useSay(), [open, setOpen] = useState(false); if (!v) return null;
  return <div className="fact"><dt>{k}</dt><dd>{secret && !open ? "••••••••" : v}</dd><span>
    {secret && <button className="mini" onClick={() => setOpen(!open)} aria-label={`${t(open ? "hide" : "show")} ${k}`}>{t(open ? "hide" : "show")}</button>}
    <button className="icon" aria-label={`${t("copy")} ${k}`} onClick={() => navigator.clipboard.writeText(v).then(() => toast(t("copied")), () => {})}><Icon n="copy" size={19} /></button></span></div>;
}
function Facts({ d }: { d: Details }) {
  const t = useSay(), group = (title: string, body: React.ReactNode) => <section className="facts"><h3>{title}</h3><dl>{body}</dl></section>;
  return <>
    {d.payment && group(t("payment"), <><Row k={t("amount")} v={money(d.payment.amount, d.payment.currency)} /><Row k={t("reference")} v={d.payment.reference} /><Row k={t("recipient")} v={d.payment.recipient} /><Row k={t("provider")} v={d.payment.provider} /><Row k={t("date")} v={d.payment.date} /></>)}
    {d.receipt && group(t("receipt"), <><Row k={t("merchant")} v={d.receipt.merchant} /><Row k={t("total")} v={money(d.receipt.total, d.receipt.currency)} /><Row k={t("number")} v={d.receipt.number} /><Row k={t("date")} v={d.receipt.date} />{d.receipt.items.length > 0 && <div className="items">{d.receipt.items.map((i, n) => <div key={n}><dt>{i.name}</dt><dd>{i.price}</dd></div>)}</div>}</>)}
    {d.wifi && group(t("wifi"), <><Row k={t("network")} v={d.wifi.network} /><Row k={t("password")} v={d.wifi.password} secret /></>)}
    {d.flight && group(t("flight"), <><Row k={t("number")} v={d.flight.number} /><Row k={t("route")} v={d.flight.from && `${d.flight.from}–${d.flight.to}`} /><Row k={t("date")} v={d.flight.date} /><Row k={t("time")} v={d.flight.time} /><Row k={t("gate")} v={d.flight.gate} /><Row k={t("seat")} v={d.flight.seat} /><Row k={t("booking")} v={d.flight.booking} /></>)}
    {d.logins && group(t("login"), d.logins.map((l, i) => <div key={i}><Row k={t("user")} v={l.user} /><Row k={t("password")} v={l.password} secret /></div>))}
    {d.qr && !d.wifi && group(t("qr"), <Row k={t("contents")} v={d.qr} />)}
    {(d.emails || d.phones || d.links) && group(t("contact"), <>{d.emails?.map((x) => <Row key={x} k={t("email")} v={x} />)}{d.phones?.map((x) => <Row key={x} k={t("phone")} v={x} />)}{d.links?.map((x) => <Row key={x} k={t("link")} v={x} />)}</>)}
  </>;
}
export function PhotoPage({ id, from }: { id: string; from: string }) {
  const t = useSay(), photos = useStore((s) => s.photos), albums = useStore((s) => s.albums), busy = useStore((s) => s.sorting);
  const list = useMemo(() => from === "all" ? photos : photos.filter((p) => (from === "loose" ? !p.albumId : p.albumId === from)), [photos, from]);
  const p = photos.find((x) => x.id === id), i = list.findIndex((x) => x.id === id), [url, setUrl] = useState(""), [sheet, setSheet] = useState<"move" | "del" | null>(null);
  useEffect(() => { let u = "", on = true; setUrl(""); void fileOf(id).then((b) => { if (b && on) setUrl((u = URL.createObjectURL(b))); }); return () => { on = false; if (u) URL.revokeObjectURL(u); }; }, [id]);
  const step = (n: number) => { const x = i >= 0 && list[i + n]; if (x) location.replace(`#/photo/${x.id}?${from}`); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (document.querySelector("dialog[open]")) return; if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); if (e.key === "Escape") goBack(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); });
  if (!p) return <main className="page"><button className="icon" onClick={() => goBack()} aria-label={t("back")}><Icon n="back" /></button><Empty title={t("missing")} body="" /></main>;
  const a = albums.find((x) => x.id === p.albumId), secrets = secretsOf(p.details);
  return <main className="viewer">
    <div className="stage"><button className="icon on-dark back" onClick={() => goBack()} aria-label={t("back")}><Icon n="back" /></button>{url && <img src={url} alt={caption(p, a, t.lang)} />}
      {i > 0 && <button className="icon on-dark prev" onClick={() => step(-1)} aria-label={t("prev")}><Icon n="back" /></button>}{i >= 0 && i < list.length - 1 && <button className="icon on-dark nxt" onClick={() => step(1)} aria-label={t("next")}><Icon n="next" /></button>}</div>
    <div className="info"><h1>{mask(caption(p, a, t.lang), secrets)}</h1>
      <button className="album-chip" onClick={() => setSheet("move")}><Gem cut={a?.cut ?? "hex"} tone={a?.tone ?? "slate"} size={34} lit={a ? 1 : 0} /><span>{a ? albumName(a, t.lang) : t("notSorted")}</span><em>{t("move")}</em></button>
      {p.status === "failed" && <p className="warn" role="status">{t("failedNote")}</p>}
      <div className="row"><button className="btn quiet" disabled={!!busy} onClick={() => sortPhotos([p.id])}><Icon n="refresh" size={19} />{t(p.status === "sorted" ? "sortAgain" : "sort")}</button>
        <button className="btn quiet" onClick={async () => { const b = await fileOf(p.id); if (b) await saveFile(new File([b], p.name, { type: b.type })).catch(() => {}); }}><Icon n="share" size={19} />{t("download")}</button>
        <button className="btn quiet red" onClick={() => setSheet("del")}><Icon n="del" size={19} />{t("del")}</button></div>
      <Facts key={p.id} d={p.details} />
      {p.text && <section className="facts"><h3>{t("textFound")}</h3><p className="ocr">{mask(p.text, secrets)}</p></section>}
      {p.status === "sorted" && (p.text || Object.keys(p.details).length > 0) && <p className="soft fine">{t("check")}</p>}
    </div>
    <MoveSheet open={sheet === "move"} onClose={() => setSheet(null)} current={p.albumId} onPick={(x) => movePhotos([p.id], x)} />
    <Confirm open={sheet === "del"} onClose={() => setSheet(null)} title={t("deleteTitle")} body={t("deleteBody")} action={t("del")} onYes={() => { goBack(); void deletePhotos([p.id]); }} />
  </main>;
}

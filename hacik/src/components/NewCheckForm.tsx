"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { JURISDICTIONS, USER_ROLES } from "@/lib/labels";

type Mode = "pdf" | "photos" | "text";
type Page = { id: string; file: File; url: string };

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_PAGES = 30;

async function imageToJpeg(file: File, maxSide: number, quality: number) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Obrázok sa nepodarilo spracovať."))), "image/jpeg", quality),
  );
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h };
}

/** Spojí fotky strán do jedného PDF priamo v prehliadači (fotky nikam neodchádzajú samostatne). */
async function photosToPdf(files: File[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  for (const [maxSide, quality] of [[2000, 0.82], [1600, 0.75], [1300, 0.68], [1000, 0.6]] as const) {
    const pdf = await PDFDocument.create();
    for (const f of files) {
      const img = await imageToJpeg(f, maxSide, quality);
      const jpg = await pdf.embedJpg(img.bytes);
      const pageW = 595.28;
      const pageH = (pageW * img.height) / img.width;
      pdf.addPage([pageW, pageH]).drawImage(jpg, { x: 0, y: 0, width: pageW, height: pageH });
    }
    const bytes = await pdf.save();
    if (bytes.length <= MAX_BYTES - 100_000) return new Blob([bytes as BlobPart], { type: "application/pdf" });
  }
  throw new Error("Fotky sú spolu príliš veľké. Skúste menej strán alebo vložte text zmluvy.");
}

export default function NewCheckForm({ aiReady }: { aiReady: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("photos");
  const [pdf, setPdf] = useState<File | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [phase, setPhase] = useState<"idle" | "preparing" | "uploading">("idle");
  const [error, setError] = useState<string | null>(null);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  useEffect(() => () => pagesRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);
  useEffect(() => {
    // Na počítači začnite nahratím PDF, na mobile fotením.
    if (window.matchMedia("(pointer: fine)").matches) setMode("pdf");
  }, []);

  function addPhotos(list: FileList | null) {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    setPages((prev) =>
      [...prev, ...imgs.map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))].slice(0, MAX_PAGES),
    );
  }
  function movePage(i: number, dir: -1 | 1) {
    setPages((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }
  function removePage(i: number) {
    setPages((prev) => {
      URL.revokeObjectURL(prev[i].url);
      return prev.filter((_, k) => k !== i);
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    data.set("source_kind", mode);
    data.delete("file");
    try {
      if (mode === "pdf") {
        if (!pdf) throw new Error("Vyberte PDF so zmluvou.");
        if (pdf.size > MAX_BYTES) throw new Error("PDF je väčšie ako 4 MB. Odfoťte zmluvu cez „Odfotiť“ alebo vložte jej text.");
        data.set("file", pdf, pdf.name);
      } else if (mode === "photos") {
        if (pages.length === 0) throw new Error("Odfoťte aspoň jednu stranu zmluvy.");
        setPhase("preparing");
        let blob: Blob;
        try {
          blob = await photosToPdf(pages.map((p) => p.file));
        } catch (err) {
          throw new Error(
            err instanceof Error && err.message.startsWith("Fotky")
              ? err.message
              : "Niektorú fotku sa nepodarilo spracovať (napr. formát HEIC). Skúste ju odfotiť priamo cez tlačidlo „Odfotiť stranu“.",
          );
        }
        data.set("file", blob, "zmluva-fotky.pdf");
        data.set("page_count", String(pages.length));
      } else {
        data.delete("file");
      }
      setPhase("uploading");
      const res = await fetch("/api/analyze", { method: "POST", body: data });
      const json = await res.json().catch(() => ({ error: "Server neodpovedal správne. Skúste to znova." }));
      if (!res.ok) throw new Error(json.error ?? "Nastala chyba.");
      router.push(`/kontrola/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nastala chyba.");
      setPhase("idle");
    }
  }

  const busy = phase !== "idle";
  return (
    <form onSubmit={onSubmit} className="form">
      {!aiReady && <div className="alert info">AI analýza ešte nie je zapnutá. Prevádzkovateľ dokončuje nastavenie – skúste to prosím neskôr.</div>}
      {error && <div className="alert error" role="alert">{error}</div>}

      <div className="card form">
        <h2 className="mt0">1. Zmluva</h2>
        <div className="tabs" role="group" aria-label="Spôsob nahratia">
          <button type="button" aria-pressed={mode === "photos"} onClick={() => setMode("photos")}>📷 Odfotiť</button>
          <button type="button" aria-pressed={mode === "pdf"} onClick={() => setMode("pdf")}>📄 Nahrať PDF</button>
          <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}>✍️ Vložiť text</button>
        </div>

        {mode === "pdf" && (
          <label>Súbor PDF (max. 4 MB)
            <input type="file" accept="application/pdf,.pdf" onChange={(e) => setPdf(e.target.files?.[0] ?? null)} />
            {pdf && <span className="hint">{pdf.name} · {(pdf.size / 1024 / 1024).toFixed(1)} MB</span>}
          </label>
        )}

        {mode === "photos" && (
          <div className="stack">
            <p className="muted small mt0">Odfoťte každú stranu zvlášť, rovno a pri dobrom svetle. Fotky spojíme do jedného PDF priamo vo vašom telefóne.</p>
            <div className="row start">
              <label className="btn secondary" style={{ display: "inline-flex" }}>
                Odfotiť stranu
                <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
              <label className="btn secondary" style={{ display: "inline-flex" }}>
                Vybrať z galérie
                <input type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
            </div>
            {pages.length > 0 && (
              <div className="thumbs">
                {pages.map((p, i) => (
                  <div className="thumb" key={p.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={`Strana ${i + 1}`} />
                    <span className="num">{i + 1}</span>
                    <div className="acts">
                      <button type="button" aria-label="Posunúť dopredu" onClick={() => movePage(i, -1)}>‹</button>
                      <button type="button" aria-label="Posunúť dozadu" onClick={() => movePage(i, 1)}>›</button>
                      <button type="button" aria-label="Odstrániť stranu" onClick={() => removePage(i)}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <span className="hint">{pages.length} / {MAX_PAGES} strán</span>
          </div>
        )}

        {mode === "text" && (
          <label>Text zmluvy
            <textarea name="text" rows={12} placeholder="Skopírujte sem celý text zmluvy…" />
          </label>
        )}
      </div>

      <div className="card form">
        <h2 className="mt0">2. Pár otázok</h2>
        <label>Akou rolou ste v zmluve vy?
          <select name="user_role" defaultValue="contractor">
            {Object.entries(USER_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Akým právom sa zmluva riadi (kde sa bude plniť)?
          <select name="jurisdiction" defaultValue="SK">
            {Object.entries(JURISDICTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Vaša situácia <span className="hint">nepovinné – napr. „som živnostník zo SK, 6 mesiacov budem pracovať na stavbe v Mníchove“</span>
          <textarea name="situation" rows={3} maxLength={1000} />
        </label>
        <label>Názov pre vás <span className="hint">nepovinné – napr. „Nájomná zmluva Ružinov“</span>
          <input type="text" name="title" maxLength={120} />
        </label>
      </div>

      <div className="card form">
        <label className="check">
          <input type="checkbox" name="consent" required />
          <span>
            Súhlasím so spracovaním dokumentu na účel analýzy. Rozumiem, že analýzu robí AI (spoločnosť Anthropic ako náš sprostredkovateľ) a že výsledok nie je právna rada.
            Ak zmluva obsahuje osobné údaje iných osôb, mám právo ich takto použiť. <Link href="/ochrana-udajov" target="_blank">Viac o ochrane údajov</Link>
          </span>
        </label>
        <button className="btn block" disabled={busy || !aiReady}>
          {phase === "preparing" ? "Pripravujem PDF z fotiek…" : phase === "uploading" ? "Nahrávam zmluvu…" : "Skontrolovať zmluvu"}
        </button>
        <p className="hint center mt0" style={{ marginBottom: 0 }}>Tip: rodné čísla a čísla účtov môžete pred odfotením zakryť – na analýzu nie sú potrebné.</p>
      </div>
    </form>
  );
}

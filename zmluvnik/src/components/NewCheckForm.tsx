"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { JURISDICTIONS, USER_ROLES } from "@/lib/config";

export default function NewCheckForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"file" | "text">("file");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const data = new FormData(e.currentTarget);
    if (mode === "file") data.delete("text"); else data.delete("file");
    try {
      const res = await fetch("/api/analyze", { method: "POST", body: data });
      const json = await res.json().catch(() => ({ error: "Neočakávaná odpoveď servera." }));
      if (!res.ok) throw new Error(json.error ?? "Chyba");
      router.push(`/kontrola/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chyba");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="stack card">
      {error && <div className="alert error">{error}</div>}
      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button type="button" className={mode === "file" ? "btn" : "btn secondary"} onClick={() => setMode("file")}>Nahrať súbor</button>
        <button type="button" className={mode === "text" ? "btn" : "btn secondary"} onClick={() => setMode("text")}>Vložiť text</button>
      </div>
      {mode === "file" ? (
        <label>Zmluva (PDF alebo fotka, max. 4 MB)
          <input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" required />
        </label>
      ) : (
        <label>Text zmluvy<textarea name="text" rows={12} required minLength={200} /></label>
      )}
      <label>Názov <span className="hint">nepovinné, napr. „Zmluva s firmou XY“</span><input type="text" name="title" maxLength={120} /></label>
      <label>Akým právom sa zmluva podľa vás riadi
        <select name="jurisdiction" defaultValue="SK">
          {Object.entries(JURISDICTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label>Vaša rola v zmluve
        <select name="user_role" defaultValue="contractor">
          {Object.entries(USER_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label>Vaša situácia <span className="hint">nepovinné, napr. „som živnostník zo SK, budem pracovať na stavbe v Mníchove 6 mesiacov“</span>
        <textarea name="situation" rows={3} maxLength={1000} />
      </label>
      <label className="check">
        <input type="checkbox" name="consent" required />
        <span>Rozumiem, že dokument spracuje AI model (Anthropic) na účel analýzy a že výsledok nie je právna rada.
          Ak zmluva obsahuje osobné údaje tretích osôb, mám právny dôvod ich poskytnúť. Pred nahraním môžete citlivé údaje (rodné čísla, čísla účtov) začierniť.</span>
      </label>
      <button className="btn" disabled={pending}>{pending ? "Analyzujem zmluvu… (môže to trvať 1–3 minúty)" : "Skontrolovať zmluvu"}</button>
    </form>
  );
}

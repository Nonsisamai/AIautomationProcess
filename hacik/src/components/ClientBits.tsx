"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const TIPS = [
  "Čítame celú zmluvu…",
  "Hľadáme jednostranné a rizikové ustanovenia…",
  "Kontrolujeme výpovedné lehoty, pokuty a zodpovednosť…",
  "Posudzujeme, či je zmluva férová pre obe strany…",
  "Pripravujeme otázky pre druhú stranu…",
];

/** Priebežne zisťuje stav analýzy a po dokončení obnoví stránku. */
export function StatusPoller({ checkId, initialStatus }: { checkId: string; initialStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let alive = true;
    const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
    const poll = async () => {
      try {
        const res = await fetch(`/api/checks/${checkId}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (!alive) return;
          setStatus(data.status);
          if (data.status === "done" || data.status === "failed") {
            router.refresh();
            return;
          }
        }
      } catch {
        /* sieť môže krátko vypadnúť – skúsime znova */
      }
      if (alive) timer = setTimeout(poll, 3000);
    };
    let timer = setTimeout(poll, 2500);
    return () => {
      alive = false;
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [checkId, router]);

  const tip = TIPS[Math.floor(seconds / 8) % TIPS.length];
  return (
    <div className="card" aria-live="polite">
      <h2 className="mt0">{status === "queued" ? "Zmluva čaká na spracovanie" : "Analyzujeme zmluvu"}</h2>
      <div className="progress" style={{ margin: "14px 0" }}><span /></div>
      <p>{tip}</p>
      <p className="muted small mt0">
        Zvyčajne to trvá 1 až 3 minúty ({Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}). Stránku môžete zavrieť – výsledok nájdete v Prehľade a dostanete upozornenie.
      </p>
    </div>
  );
}

export function PrintButton() {
  return (
    <button type="button" className="btn secondary small" onClick={() => window.print()}>
      Vytlačiť / uložiť ako PDF
    </button>
  );
}

export function ConfirmSubmit({ label, confirmText, className = "btn danger small" }: { label: string; confirmText: string; className?: string }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}

export function SubmitButton({ label, pendingLabel, className = "btn" }: { label: string; pendingLabel?: string; className?: string }) {
  const [pending, setPending] = useState(false);
  return (
    <button type="submit" className={className} aria-busy={pending} onClick={(e) => {
      const form = (e.currentTarget as HTMLButtonElement).form;
      if (form && form.checkValidity()) setTimeout(() => setPending(true), 0);
    }} disabled={pending}>
      {pending ? pendingLabel ?? "Odosielam…" : label}
    </button>
  );
}

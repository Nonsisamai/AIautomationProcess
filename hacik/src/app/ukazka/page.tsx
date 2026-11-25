import Link from "next/link";
import Report from "@/components/Report";
import { SAMPLE_ANALYSIS } from "@/lib/sample";

export const metadata = { title: "Ukážka výsledku" };

export default function Page() {
  return (
    <>
      <div className="alert neutral">
        <strong>Ukážka.</strong> Takto vyzerá výsledok kontroly. Zmluva aj osoby sú vymyslené – ide o typickú situáciu slovenského živnostníka, ktorý má pracovať pre firmu v Nemecku.
      </div>
      <h1>Rámcová zmluva o spolupráci</h1>
      <p className="muted small">Nemecko · vaša rola: dodávateľ / živnostník (SZČO)</p>
      <Report r={SAMPLE_ANALYSIS} />
      <div className="card center">
        <h2 className="mt0">Vyskúšajte to na svojej zmluve</h2>
        <Link className="btn" href="/registracia">Skontrolovať zmluvu zadarmo</Link>
      </div>
    </>
  );
}

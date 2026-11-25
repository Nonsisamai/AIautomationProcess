import Link from "next/link";
import { config, euro } from "@/lib/config";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Skontrolujte zmluvu skôr, než ju podpíšete.</h1>
        <p className="lead">
          Nahrajte zmluvu a za pár minút uvidíte, kde sú riziká, či je vyvážená pre obe strany
          a či ju má posúdiť advokát. Ak áno, advokáti vám pošlú cenovú ponuku vopred.
        </p>
        <p className="row" style={{ justifyContent: "flex-start" }}>
          <Link className="btn" href="/registracia">Skontrolovať zmluvu zadarmo</Link>
          <Link className="btn secondary" href="/pre-advokatov">Som advokát</Link>
        </p>
      </section>

      <h2>Ako to funguje</h2>
      <div className="grid">
        <div className="card"><h3>1. AI semafor</h3><p className="muted">Zelená, oranžová alebo červená. K tomu konkrétne riziká bod po bode, návrhy úprav a otázky pre druhú stranu.</p></div>
        <div className="card"><h3>2. Treba advokáta?</h3><p className="muted">Povieme vám na rovinu, kedy stačí zmluvu vyjednať a kedy sa oplatí ju dať pozrieť odborníkovi.</p></div>
        <div className="card"><h3>3. Cenové ponuky</h3><p className="muted">Overení advokáti vidia len anonymné zhrnutie a pošlú vám pevnú cenu a termín. Vy si vyberiete.</p></div>
        <div className="card"><h3>4. Overená zmluva</h3><p className="muted">Advokát vydá certifikát s kódom. Druhá strana si overí, že ide presne o tento dokument.</p></div>
      </div>

      <h2>Pre koho</h2>
      <ul>
        <li>Živnostníci, ktorí pracujú pre firmu na Slovensku alebo v Nemecku či Rakúsku</li>
        <li>Nájomcovia a prenajímatelia, kupujúci a predávajúci</li>
        <li>Malé firmy, ktoré nemajú vlastného právnika</li>
      </ul>

      <h2>Cena</h2>
      <div className="grid">
        <div className="card"><h3>AI kontrola</h3><p><strong>Zadarmo</strong> · {config.freeChecksPerDay}× denne</p></div>
        <div className="card"><h3>Kontrola advokátom</h3><p>Odmena podľa ponuky advokáta + poplatok platformy {euro(config.platformReviewFeeCents)}</p></div>
      </div>

      <p className="disclaimer">
        AI analýza nie je právna služba a nenahrádza posúdenie advokátom. Advokáti na platforme poskytujú
        právne služby vo vlastnom mene a na vlastnú zodpovednosť. Odmenu advokáta platíte priamo advokátovi.
      </p>
    </>
  );
}

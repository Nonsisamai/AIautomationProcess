import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { config, euro } from "@/lib/config";

export default async function Home({ searchParams }: { searchParams: Promise<{ ucet?: string }> }) {
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  const { ucet } = await searchParams;
  return (
    <>
      {ucet === "vymazany" && <div className="alert ok">Váš účet a všetky vaše údaje boli vymazané.</div>}
      <section className="hero">
        <h1>Nájdeme háčik v zmluve skôr, než ju podpíšete.</h1>
        <p className="lead">
          Nahrajte zmluvu alebo ju odfoťte mobilom. Do pár minút uvidíte riziká, či je férová pre obe strany a či ju treba
          ukázať advokátovi. Ak áno, overení advokáti vám pošlú pevnú cenu vopred.
        </p>
        <div className="row start">
          <Link className="btn" href="/registracia">Skontrolovať zmluvu zadarmo</Link>
          <Link className="btn secondary" href="/ukazka">Pozrieť ukážku výsledku</Link>
        </div>
        <div className="trust">
          <span>Šifrované uloženie dokumentov</span>
          <span>Zmluvu vidíte len vy, kým ju sami nezdieľate</span>
          <span>Advokáti overení v zozname advokátov</span>
          <span>Vymazanie jedným klikom</span>
        </div>
      </section>

      <h2>Ako to funguje</h2>
      <div className="grid">
        <div className="card"><div className="step-num">1</div><h3 className="mt0">Nahrajte alebo odfoťte</h3><p className="muted">PDF, fotky papierovej zmluvy alebo vložený text. Poviete nám, akú máte v zmluve rolu.</p></div>
        <div className="card"><div className="step-num">2</div><h3 className="mt0">AI semafor</h3><p className="muted">Zelená, oranžová alebo červená. Riziká bod po bode, čo v zmluve chýba, otázky pre druhú stranu a ďalšie kroky.</p></div>
        <div className="card"><div className="step-num">3</div><h3 className="mt0">Advokát, keď treba</h3><p className="muted">Advokáti vidia len anonymný prehľad a pošlú cenu a termín. Vyberiete si a až potom im zmluvu sprístupníte.</p></div>
        <div className="card"><div className="step-num">4</div><h3 className="mt0">Potvrdenie pre druhú stranu</h3><p className="muted">Advokát môže vydať potvrdenie s kódom. Druhá strana si overí, že ide presne o ten istý dokument.</p></div>
      </div>

      <h2>Pre koho je Háčik</h2>
      <div className="grid two">
        <div className="card">
          <h3 className="mt0">Živnostníci a malé firmy</h3>
          <ul className="checks">
            <li>Zmluvy o spolupráci a o dielo, rámcové zmluvy</li>
            <li>Práca na živnosť v Nemecku a Rakúsku – riziko zdanlivej samostatnej zárobkovej činnosti, formulár A1</li>
            <li>Obchodné podmienky dodávateľov, leasing, prenájom priestorov</li>
          </ul>
        </div>
        <div className="card">
          <h3 className="mt0">Ľudia v bežnom živote</h3>
          <ul className="checks">
            <li>Nájomné zmluvy na byt</li>
            <li>Pracovné zmluvy a dohody</li>
            <li>Kúpne zmluvy, zmluvy o pôžičke, zmluvy so stavebnou firmou</li>
          </ul>
        </div>
      </div>

      <h2>Cena</h2>
      <div className="grid">
        <div className="card">
          <h3 className="mt0">AI kontrola</h3>
          <p className="kpi">0 €</p>
          <p className="muted">{config.freeChecksPerDay} kontroly denne. Semafor, riziká, chýbajúce body, otázky a ďalšie kroky.</p>
        </div>
        <div className="card">
          <h3 className="mt0">Kontrola advokátom</h3>
          <p className="kpi">podľa ponuky</p>
          <p className="muted">Cenu určí advokát vopred a platíte ju priamo jemu. Za sprostredkovanie platíte platforme {euro(config.platformReviewFeeCents)} až po výbere advokáta.</p>
        </div>
      </div>

      <h2>Čo AI vie a čo nie</h2>
      <div className="card soft">
        <p>
          AI rýchlo prečíta celú zmluvu a upozorní na podozrivé miesta, ktoré by laik ľahko prehliadol. Nie je to však advokát:
          môže sa pomýliť a nenesie zodpovednosť za radu. Preto pri každej zmluve úprimne povieme, kedy stačí zmluvu vyjednať a kedy
          je rozumné zaplatiť si advokáta.
        </p>
      </div>

      <h2>Časté otázky</h2>
      <details><summary>Je výsledok AI právna rada?</summary><p>Nie. AI analýza je informačná pomôcka. Právne posúdenie s plnou zodpovednosťou poskytujú len advokáti, ktorých si v aplikácii môžete vybrať.</p></details>
      <details><summary>Kto uvidí moju zmluvu?</summary><p>Len vy. Dokument je uložený šifrovane. Advokátovi ho sprístupníme až vtedy, keď prijmete jeho ponuku a výslovne s tým súhlasíte. Na analýzu ho spracuje AI model spoločnosti Anthropic ako náš sprostredkovateľ.</p></details>
      <details><summary>Používa sa moja zmluva na trénovanie AI?</summary><p>Nie. Dokumenty posielame cez komerčné API, pri ktorom poskytovateľ podľa svojich podmienok údaje na trénovanie modelov nepoužíva.</p></details>
      <details><summary>Ako vyberáte advokátov?</summary><p>Každého advokáta pred schválením overujeme v zozname advokátov príslušnej komory a kontaktujeme ho cez údaje uvedené v tomto zozname.</p></details>
      <details><summary>Čo je potvrdenie od advokáta?</summary><p>Advokát môže po posúdení vydať potvrdenie s jedinečným kódom. Je viazané na odtlačok konkrétneho súboru, takže každá zmena v dokumente sa prejaví. Druhá strana si ho overí na stránke <Link href="/overenie">Overiť potvrdenie</Link>.</p></details>
      <details><summary>Môžem svoje údaje vymazať?</summary><p>Áno, kedykoľvek: jednotlivú zmluvu aj celý účet. Originály dokumentov navyše automaticky mažeme po {config.documentRetentionDays} dňoch.</p></details>

      <div className="card center" style={{ marginTop: 32 }}>
        <h2 className="mt0">Skúste to na zmluve, ktorú máte práve pred sebou</h2>
        <p className="muted">Registrácia trvá 30 sekúnd. Prvé kontroly sú zadarmo.</p>
        <Link className="btn" href="/registracia">Začať</Link>
      </div>
    </>
  );
}

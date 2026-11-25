import Link from "next/link";

export const metadata = { title: "Pre advokátov" };

export default function Page() {
  return (
    <article className="narrow">
      <h1>Pre advokátov</h1>
      <p className="lead muted" style={{ fontSize: "1.15rem" }}>Klienti, ktorí už vedia, čo potrebujú. Vy určujete cenu, termín a rozsah. Bez provízie.</p>
      <div className="grid two">
        <div className="card"><h3 className="mt0">Pripravení klienti</h3><p className="muted">Ku každej zmluve dostanete AI rozbor rizík ako pomôcku. Klient prichádza so zrozumiteľnou požiadavkou a termínom.</p></div>
        <div className="card"><h3 className="mt0">Vaša odmena je celá vaša</h3><p className="muted">Platforma si z odmeny nič neberie a za klienta neplatíte. Fakturujete priamo klientovi.</p></div>
        <div className="card"><h3 className="mt0">Žiadna administratíva navyše</h3><p className="muted">Ponuka na pár klikov, dokument a správy na jednom mieste, šifrované uloženie.</p></div>
        <div className="card"><h3 className="mt0">Potvrdenie pre druhú stranu</h3><p className="muted">Ak chcete, vydáte potvrdenie viazané na presný dokument – overiteľné online.</p></div>
      </div>
      <h2>Ako sa zapojiť</h2>
      <ol>
        <li>Zaregistrujte sa a uveďte komoru a evidenčné číslo.</li>
        <li>Overíme váš zápis v zozname advokátov a ozveme sa vám.</li>
        <li>Vyberte si krajiny a špecializácie. O nových požiadavkách vám dáme vedieť.</li>
      </ol>
      <p className="disclaimer">Model je navrhnutý tak, aby advokát neplatil za získanie klienta a nedelil sa o odmenu. Podrobnosti sú v <Link href="/podmienky-advokati">podmienkach pre advokátov</Link>.</p>
      <p><Link className="btn" href="/registracia?rola=advokat">Zaregistrovať sa ako advokát</Link></p>
    </article>
  );
}

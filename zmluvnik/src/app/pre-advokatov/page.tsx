import Link from "next/link";

export const metadata = { title: "Pre advokátov – Zmluvník" };

export default function Page() {
  return (
    <article style={{ maxWidth: 760 }}>
      <h1>Pre advokátov</h1>
      <p className="lead muted">Klienti, ktorí už vedia, čo potrebujú. Vy určujete cenu, termín a rozsah.</p>
      <h2>Ako to funguje</h2>
      <ol>
        <li>Zaregistrujete sa a my overíme váš zápis v zozname advokátov.</li>
        <li>Vidíte anonymizované požiadavky z krajín, ktorých právo posudzujete: typ zmluvy, rozsah rizík a poznámku klienta.</li>
        <li>Pošlete pevnú cenu a termín. Klient si vyberie.</li>
        <li>Po výbere dostanete zmluvu, AI analýzu ako pomôcku a kontakt na klienta. Zmluvu o poskytovaní právnych služieb uzatvárate priamo s klientom.</li>
        <li>Odovzdáte stanovisko a ak chcete, vydáte certifikát viazaný na odtlačok dokumentu.</li>
      </ol>
      <h2>Peniaze</h2>
      <ul>
        <li><strong>Vaša odmena je celá vaša.</strong> Fakturujete ju priamo klientovi. Platforma si z nej nestrháva províziu.</li>
        <li>Klient platí platforme samostatný paušálny poplatok za technickú službu.</li>
        <li>Počas pilotnej fázy je účasť bezplatná. Neskôr plánujeme paušálne mesačné predplatné za nástroje, nezávislé od počtu zákaziek.</li>
      </ul>
      <p className="disclaimer">Model je navrhnutý tak, aby advokát neplatil za získanie klienta ani sa nedelil o odmenu. Pred spustením ho konzultujeme so Slovenskou advokátskou komorou.</p>
      <p><Link className="btn" href="/registracia?rola=advokat">Zaregistrovať sa ako advokát</Link></p>
    </article>
  );
}

import { config } from "@/lib/config";

export const metadata = { title: "Podmienky pre advokátov" };

export default function Page() {
  const o = config.operator;
  return (
    <article className="legal">
      <h1>Podmienky pre advokátov</h1>
      <div className="alert info">Návrh na pilotnú prevádzku. Pred ostrým spustením ho dajte skontrolovať advokátovi a prekonzultujte so stavovskou organizáciou.</div>

      <h2>1. Kto môže platformu používať</h2>
      <p>Advokát zapísaný v zozname advokátov príslušnej komory s platným poistením zodpovednosti za škodu. Pred schválením overujeme zápis a kontaktujeme advokáta
        cez údaje uvedené v zozname komory. Advokát nás bez odkladu informuje o pozastavení alebo zániku oprávnenia.</p>

      <h2>2. Peniaze</h2>
      <ul>
        <li>Advokát platforme <strong>neplatí žiadnu províziu ani podiel z odmeny</strong> a za získanie klienta nič neplatí.</li>
        <li>Odmenu si advokát určuje sám v ponuke a fakturuje ju klientovi priamo. Platforma odmenu nevyberá ani nespravuje.</li>
        <li>Klient platí platforme samostatný paušálny poplatok za technickú službu, nezávislý od odmeny advokáta.</li>
        <li>Počas pilotnej prevádzky je účasť pre advokátov bezplatná. Prípadné budúce paušálne predplatné za nástroje oznámime najmenej 30 dní vopred.</li>
      </ul>

      <h2>3. Ako funguje zákazka</h2>
      <ol>
        <li>Advokát vidí anonymizovaný prehľad požiadavky a môže poslať ponuku (cena, termín, rozsah).</li>
        <li>Klient si ponuky porovná. Ponuky sa zobrazujú zoradené podľa ceny od najnižšej; platforma ich nezvýhodňuje za odplatu.</li>
        <li>Po prijatí ponuky advokát dostane dokument a kontakt na klienta. Zmluvu o poskytnutí právnych služieb uzatvára s klientom priamo, overí konflikt záujmov
          a splní povinnosti identifikácie podľa predpisov, ktoré sa naňho vzťahujú.</li>
        <li>Ak advokát zákazku nemôže prijať (napr. konflikt záujmov), odmietne ju bez zbytočného odkladu.</li>
      </ol>

      <h2>4. Mlčanlivosť a údaje</h2>
      <p>Advokát je vo vzťahu ku klientovi samostatným prevádzkovateľom osobných údajov a viaže ho povinnosť mlčanlivosti. Dokumenty sťahuje len na účel zákazky.</p>

      <h2>5. Potvrdenia</h2>
      <p>Potvrdenie o kontrole vydáva advokát vo vlastnom mene a môže ho kedykoľvek zrušiť. Prevádzkovateľ môže potvrdenie zrušiť, ak advokát stratí oprávnenie.</p>

      <h2>6. Obmedzenie a ukončenie</h2>
      <p>Účet môžeme pozastaviť, ak advokát stratí oprávnenie, poruší tieto podmienky alebo zákon; dôvod uvedieme. Advokát môže spoluprácu ukončiť kedykoľvek, zákazky
        v priebehu však dokončí alebo ich riadne odmietne. Sťažnosti prijímame na {o.email} a vybavíme ich do 30 dní.</p>
    </article>
  );
}

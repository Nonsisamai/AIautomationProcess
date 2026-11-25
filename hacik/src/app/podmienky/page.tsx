import Link from "next/link";
import { config, euro } from "@/lib/config";
import { TERMS_VERSION } from "@/lib/config";

export const metadata = { title: "Obchodné podmienky" };

export default function Page() {
  const o = config.operator;
  return (
    <article className="legal">
      <h1>Obchodné podmienky</h1>
      <p className="muted small">Verzia {TERMS_VERSION}</p>
      <div className="alert info">Návrh na pilotnú prevádzku. Pred spustením platenej prevádzky ho musí skontrolovať advokát.</div>

      <h2>1. Prevádzkovateľ</h2>
      <p>{o.name}, IČO {o.id}, so sídlom {o.address}, {o.register}, e-mail {o.email} (ďalej „prevádzkovateľ“).</p>

      <h2>2. Čo Háčik robí</h2>
      <p>Háčik je online platforma, ktorá (a) pomocou umelej inteligencie vytvára automatickú informačnú analýzu nahratej zmluvy a (b) umožňuje používateľom
        požiadať advokátov o cenovú ponuku na posúdenie zmluvy a komunikovať s nimi.</p>

      <h2>3. Čo Háčik nerobí</h2>
      <p><strong>Prevádzkovateľ nie je advokát a neposkytuje právne služby.</strong> AI analýza je všeobecná informácia vytvorená automaticky; nie je to právna rada,
        stanovisko ani odporúčanie konať. Môže byť neúplná alebo nesprávna. Pri rozhodovaní o podpise zmluvy sa na ňu nespoliehajte ako na jediný zdroj.
        Používateľ komunikuje so systémom umelej inteligencie.</p>

      <h2>4. Právne služby advokátov</h2>
      <p>Právne služby poskytuje výlučne advokát, ktorého si používateľ vyberie, vo vlastnom mene a na vlastnú zodpovednosť. Prijatím ponuky advokáta vzniká zmluvný vzťah
        priamo medzi používateľom a advokátom. Odmenu advokáta platí používateľ priamo advokátovi. Prevádzkovateľ nie je stranou tohto vzťahu a na odmene advokáta sa nepodieľa.</p>

      <h2>5. Ceny a platby</h2>
      <ul>
        <li>AI analýza je bezplatná v rozsahu {config.freeChecksPerDay} analýz za 24 hodín.</li>
        <li>Poplatok platformy za sprostredkovanie kontroly zmluvy advokátom je {euro(config.platformReviewFeeCents)} vrátane DPH (ak je prevádzkovateľ platiteľom DPH).
          Platí sa kartou cez platobnú bránu Stripe až pri výbere advokáta. Je to odplata za technickú službu platformy (správa požiadavky, šifrované sprístupnenie dokumentu,
          komunikácia, potvrdenie) a nezávisí od výšky odmeny advokáta.</li>
        <li>Ak advokát zákazku odmietne, používateľ si môže vybrať iného advokáta bez ďalšieho poplatku. Ak advokát posúdenie nedodá, poplatok vrátime.</li>
      </ul>

      <h2>6. Odstúpenie od zmluvy</h2>
      <p>Spotrebiteľ môže od zmluvy o poskytnutí služby platformy odstúpiť bez udania dôvodu do 14 dní od jej uzavretia oznámením na {o.email}.
        Ak výslovne požiada, aby sme so službou začali pred uplynutím tejto lehoty (sprístupnenie zmluvy vybranému advokátovi), a služba bola úplne poskytnutá,
        právo na odstúpenie zaniká; ak bola poskytnutá čiastočne, uhradí pomernú časť ceny.</p>

      <h2>7. Potvrdenie advokáta</h2>
      <p>Potvrdenie o kontrole vydáva advokát. Potvrdzuje len to, že posúdil dokument so zhodným odtlačkom (SHA-256) v uvedený deň z pohľadu svojho klienta.
        Nie je zárukou ani právnou radou pre druhú zmluvnú stranu.</p>

      <h2>8. Povinnosti používateľa</h2>
      <p>Používateľ nahráva len dokumenty, ktoré má právo takto použiť, neuvádza nadbytočné osobné údaje iných osôb a nepoužíva službu v rozpore so zákonom.
        Prístupové údaje chráni pred zneužitím.</p>

      <h2>9. Zodpovednosť</h2>
      <p>Prevádzkovateľ zodpovedá za riadne poskytovanie služby platformy podľa všeobecne záväzných predpisov. Za obsah AI analýzy ako informácie a za rozhodnutia,
        ktoré používateľ na jej základe urobí, nezodpovedá v rozsahu, v akom to zákon pripúšťa. Za právne služby zodpovedá advokát, ktorý ich poskytol.</p>

      <h2>10. Nahlasovanie nezákonného obsahu</h2>
      <p>Nezákonný obsah (napr. v profile alebo ponuke advokáta) nám nahláste na {o.email}. Oznámenie posúdime bez zbytočného odkladu a o výsledku vás informujeme.</p>

      <h2>11. Reklamácie a spory</h2>
      <p>Reklamácie a sťažnosti prijímame na {o.email} a vybavíme ich do 30 dní. Spotrebiteľ má právo obrátiť sa na prevádzkovateľa so žiadosťou o nápravu a,
        ak nebude spokojný, podať návrh na alternatívne riešenie sporu subjektu alternatívneho riešenia sporov (napr. Slovenská obchodná inšpekcia).
        Podmienky sa riadia právom Slovenskej republiky; spotrebiteľa to nezbavuje ochrany podľa práva štátu jeho bydliska.</p>

      <h2>12. Zmeny podmienok</h2>
      <p>O zmene podmienok vás vopred informujeme v aplikácii alebo e-mailom. Ochranu osobných údajov upravujú <Link href="/ochrana-udajov">zásady ochrany osobných údajov</Link>.</p>
    </article>
  );
}

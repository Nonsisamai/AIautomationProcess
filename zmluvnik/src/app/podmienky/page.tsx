import { config, euro } from "@/lib/config";

export const metadata = { title: "Obchodné podmienky – Zmluvník" };

export default function Page() {
  const o = config.operator;
  return (
    <article className="legal" style={{ maxWidth: 760 }}>
      <h1>Obchodné podmienky</h1>
      <div className="alert info">NÁVRH – pred spustením musí text skontrolovať a schváliť advokát.</div>
      <h2>1. Prevádzkovateľ</h2>
      <p>{o.name}, IČO {o.id}, sídlo {o.address}, e-mail {o.email} (ďalej „prevádzkovateľ“).</p>
      <h2>2. Čo platforma robí a čo nerobí</h2>
      <p>Platforma Zmluvník poskytuje (a) automatickú informačnú analýzu textu zmluvy pomocou umelej inteligencie a (b) technický priestor,
        v ktorom môžu používatelia požiadať advokátov o cenovú ponuku a advokáti môžu poskytovať právne služby.</p>
      <p><strong>Prevádzkovateľ nie je advokát a neposkytuje právne služby.</strong> Výstup AI analýzy je všeobecná informácia, nie právna rada,
        a môže byť neúplný alebo nesprávny. Používateľ komunikuje s AI systémom.</p>
      <h2>3. Právne služby advokátov</h2>
      <p>Právne služby poskytuje advokát vo vlastnom mene, na vlastnú zodpovednosť a podľa predpisov o advokácii. Zmluvný vzťah o poskytovaní právnych služieb
        vzniká priamo medzi používateľom a advokátom. Odmenu advokáta hradí používateľ priamo advokátovi na základe jeho faktúry.
        Prevádzkovateľ nie je stranou tohto vzťahu, nepodieľa sa na odmene advokáta a nezodpovedá za obsah právnej služby.</p>
      <h2>4. Ceny</h2>
      <ul>
        <li>AI analýza: bezplatne v rozsahu {config.freeChecksPerDay} analýz denne.</li>
        <li>Poplatok platformy za sprostredkovanie kontroly advokátom: {euro(config.platformReviewFeeCents)} vrátane DPH, splatný pri výbere advokáta.
          Je to odplata za technickú službu platformy (správa požiadavky, zabezpečené sprístupnenie dokumentu, certifikát) a nie je odvodený od odmeny advokáta.</li>
      </ul>
      <h2>5. Odstúpenie od zmluvy (spotrebitelia)</h2>
      <p>Spotrebiteľ môže od zmluvy o službe platformy odstúpiť do 14 dní. Ak výslovne požiada o začatie poskytovania služby pred uplynutím tejto lehoty
        (sprístupnenie dokumentu advokátovi) a služba bola úplne poskytnutá, stráca právo na odstúpenie.</p>
      <h2>6. Certifikát „Overené advokátom“</h2>
      <p>Certifikát vydáva advokát a potvrdzuje len to, že posúdil dokument s uvedeným odtlačkom (SHA-256) v uvedený deň, z pohľadu svojho klienta.
        Nie je zárukou pre druhú zmluvnú stranu.</p>
      <h2>7. Povinnosti používateľa</h2>
      <p>Používateľ nahráva len dokumenty, na ktorých spracovanie má právo, a neuvádza nadbytočné osobné údaje tretích osôb.</p>
      <h2>8. Zodpovednosť</h2>
      <p>Prevádzkovateľ nezodpovedá za rozhodnutia prijaté na základe AI analýzy. Zodpovednosť prevádzkovateľa je, v rozsahu prípustnom zákonom, obmedzená na výšku
        poplatkov uhradených používateľom za posledných 12 mesiacov.</p>
      <h2>9. Reklamácie a spory</h2>
      <p>Reklamácie prijímame na {o.email}. Spotrebiteľ sa môže obrátiť na Slovenskú obchodnú inšpekciu alebo využiť platformu RSO.
        Tieto podmienky sa riadia právom Slovenskej republiky.</p>
    </article>
  );
}

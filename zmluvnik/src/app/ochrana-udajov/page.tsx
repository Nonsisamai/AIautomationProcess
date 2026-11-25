import { config } from "@/lib/config";

export const metadata = { title: "Ochrana osobných údajov – Zmluvník" };

export default function Page() {
  const o = config.operator;
  return (
    <article className="legal" style={{ maxWidth: 760 }}>
      <h1>Ochrana osobných údajov</h1>
      <div className="alert info">NÁVRH – pred spustením skontrolovať s advokátom alebo zodpovednou osobou (DPO).</div>
      <h2>Prevádzkovateľ</h2>
      <p>{o.name}, IČO {o.id}, {o.address}, {o.email}.</p>
      <h2>Aké údaje spracúvame a prečo</h2>
      <table><tbody>
        <tr><th>Účet (meno, e-mail, heslo v hashovanej podobe)</th><td>plnenie zmluvy – čl. 6 ods. 1 písm. b) GDPR</td></tr>
        <tr><th>Nahrané zmluvy a ich analýzy</th><td>plnenie zmluvy; údaje tretích osôb v zmluve – oprávnený záujem používateľa a prevádzkovateľa (písm. f)</td></tr>
        <tr><th>Údaje advokátov (meno, evidenčné číslo, kancelária)</th><td>plnenie zmluvy; zverejnenie na certifikáte so súhlasom advokáta</td></tr>
        <tr><th>Platobné údaje</th><td>spracúva Stripe; my ukladáme len stav platby – plnenie zmluvy, zákonné povinnosti (účtovníctvo)</td></tr>
      </tbody></table>
      <h2>Príjemcovia (sprostredkovatelia)</h2>
      <ul>
        <li>Anthropic – AI analýza dokumentu (údaje sa nepoužívajú na trénovanie modelov podľa obchodných podmienok API).</li>
        <li>Poskytovateľ hostingu a databázy (región EÚ).</li>
        <li>Stripe – platby.</li>
        <li>Advokát, ktorého si používateľ sám vyberie – až po výslovnom súhlase.</li>
      </ul>
      <p>Pri prenose mimo EHP sa používajú štandardné zmluvné doložky alebo rozhodnutie o primeranosti (EU-US Data Privacy Framework).</p>
      <h2>Doba uchovávania</h2>
      <p>Zmluvy a analýzy uchovávame, kým ich nevymažete (tlačidlo „Vymazať“ pri každej zmluve), najdlhšie 12 mesiacov od poslednej aktivity.
        Záznam certifikátu (odtlačok dokumentu, advokát, dátum) uchovávame počas trvania platformy, aby bol certifikát overiteľný.</p>
      <h2>Vaše práva</h2>
      <p>Prístup, oprava, vymazanie, obmedzenie, prenosnosť, námietka a podanie sťažnosti na Úrad na ochranu osobných údajov SR. Kontakt: {o.email}.</p>
      <h2>Bezpečnosť</h2>
      <p>Šifrované spojenie (HTTPS), šifrovanie databázy u poskytovateľa, prístup k dokumentu má len jeho vlastník a vybraný advokát.</p>
    </article>
  );
}

import { config } from "@/lib/config";

export const metadata = { title: "Ochrana osobných údajov" };

export default function Page() {
  const o = config.operator;
  return (
    <article className="legal">
      <h1>Ochrana osobných údajov</h1>
      <div className="alert info">Návrh na pilotnú prevádzku. Pred ostrým spustením ho dajte skontrolovať advokátovi alebo zodpovednej osobe.</div>

      <h2>Kto je prevádzkovateľ</h2>
      <p>{o.name}, IČO {o.id}, {o.address}. Kontakt pre otázky k osobným údajom: {o.email}.</p>

      <h2>Aké údaje spracúvame, na čo a na akom základe</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Údaje</th><th>Účel</th><th>Právny základ (GDPR)</th><th>Ako dlho</th></tr></thead>
          <tbody>
            <tr><td>Meno, e-mail, heslo (len ako hash)</td><td>účet a prihlasovanie</td><td>plnenie zmluvy, čl. 6 ods. 1 písm. b)</td><td>do vymazania účtu</td></tr>
            <tr><td>Nahrané zmluvy (šifrované)</td><td>AI analýza a posúdenie advokátom</td><td>plnenie zmluvy; údaje tretích osôb v zmluve – oprávnený záujem, písm. f)</td><td>originál {config.documentRetentionDays} dní, potom automaticky vymazaný; skôr na váš pokyn</td></tr>
            <tr><td>AI analýzy, správy, stanoviská advokátov (šifrované)</td><td>poskytovanie služby</td><td>plnenie zmluvy</td><td>do vymazania zmluvy alebo účtu</td></tr>
            <tr><td>Údaje advokátov (meno, komora, ev. číslo, kancelária)</td><td>overenie advokáta, ponuky, verejné potvrdenia</td><td>plnenie zmluvy, oprávnený záujem na overiteľnosti potvrdení</td><td>počas trvania účtu; pri vydaných potvrdeniach počas ich platnosti</td></tr>
            <tr><td>Platobné údaje</td><td>úhrada poplatku</td><td>plnenie zmluvy, zákonné povinnosti (účtovníctvo)</td><td>podľa účtovných predpisov (10 rokov)</td></tr>
            <tr><td>Technické záznamy (IP adresa pri limitoch, záznamy o prístupe k dokumentom)</td><td>bezpečnosť, ochrana pred zneužitím</td><td>oprávnený záujem</td><td>limity 2 dni, záznamy o prístupe 2 roky</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Komu údaje poskytujeme</h2>
      <ul>
        <li><strong>Anthropic PBC</strong> (USA) – AI model, ktorý analyzuje zmluvu. Údaje sa podľa jeho obchodných podmienok nepoužívajú na trénovanie modelov.</li>
        <li><strong>Vercel Inc.</strong> (USA) – hosting aplikácie, servery v regióne Frankfurt.</li>
        <li><strong>Neon</strong> – databáza v regióne Frankfurt (EÚ).</li>
        <li><strong>Stripe</strong> – spracovanie platieb kartou.</li>
        <li><strong>Resend</strong> – odosielanie e-mailových upozornení (ak sú zapnuté).</li>
        <li><strong>Advokát, ktorého si sami vyberiete</strong> – až po vašom výslovnom súhlase; ďalej je samostatným prevádzkovateľom.</li>
      </ul>
      <p>So sprostredkovateľmi máme uzatvorené zmluvy o spracúvaní údajov. Pri prenose do USA sa opierame o rozhodnutie Komisie o primeranosti (EU-US Data Privacy Framework)
        alebo o štandardné zmluvné doložky EÚ.</p>

      <h2>Bezpečnosť</h2>
      <p>Spojenie je šifrované (HTTPS). Dokumenty, analýzy, správy a stanoviská ukladáme šifrované kľúčom AES-256, ku ktorému nemá prístup poskytovateľ databázy.
        Dokument vidí len jeho vlastník a advokát, ktorému ho vlastník sprístupní. Každé stiahnutie dokumentu advokátom zaznamenávame.</p>

      <h2>Automatizované rozhodovanie</h2>
      <p>AI analýza je informačná pomôcka. Nerobíme o vás automatizované rozhodnutia s právnymi účinkami.</p>

      <h2>Cookies</h2>
      <p>Používame len jeden nevyhnutný cookie na prihlásenie. Nepoužívame reklamné ani analytické cookies, preto sa vás na súhlas nepýtame.</p>

      <h2>Vaše práva</h2>
      <p>Máte právo na prístup, opravu, vymazanie, obmedzenie spracúvania, prenosnosť (export nájdete v sekcii Účet), namietať proti spracúvaniu na základe oprávneného záujmu
        a podať sťažnosť Úradu na ochranu osobných údajov SR (dataprotection.gov.sk). Zmluvu aj celý účet môžete kedykoľvek sami vymazať v aplikácii.</p>
    </article>
  );
}

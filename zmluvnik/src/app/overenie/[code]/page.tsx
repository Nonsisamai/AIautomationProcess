import { sql } from "@/lib/db";
import { dateSk, VERDICTS } from "@/lib/config";
import HashCompare from "@/components/HashCompare";

export const metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const clean = decodeURIComponent(code).toUpperCase().slice(0, 32);
  const [c] = await sql<{ code: string; verdict: string; contract_title: string; doc_sha256: string; issued_at: Date; revoked_at: Date | null; lawyer: string; firm: string | null; sak_number: string; bar: string }[]>`
    SELECT c.code, c.verdict, c.contract_title, c.doc_sha256, c.issued_at, c.revoked_at,
           u.name AS lawyer, lp.firm, lp.sak_number, lp.bar
    FROM certificates c JOIN users u ON u.id = c.lawyer_id JOIN lawyer_profiles lp ON lp.user_id = c.lawyer_id
    WHERE c.code = ${clean}`;
  if (!c) {
    return (<><h1>Certifikát sa nenašiel</h1><div className="alert error">Certifikát s kódom <span className="code">{clean}</span> neexistuje. Skontrolujte kód.</div></>);
  }
  return (
    <div style={{ maxWidth: 680 }}>
      <h1>Certifikát overenia zmluvy</h1>
      {c.revoked_at ? <div className="alert error">Certifikát bol {dateSk(c.revoked_at)} zrušený a nie je platný.</div>
        : <div className="alert ok">✔ Platný certifikát</div>}
      <div className="card">
        <table><tbody>
          <tr><th>Kód</th><td className="code">{c.code}</td></tr>
          <tr><th>Zmluva</th><td>{c.contract_title}</td></tr>
          <tr><th>Záver advokáta</th><td>{VERDICTS[c.verdict]}</td></tr>
          <tr><th>Advokát</th><td>{c.lawyer}{c.firm ? `, ${c.firm}` : ""}</td></tr>
          <tr><th>Evidenčné číslo</th><td>{c.bar} {c.sak_number}</td></tr>
          <tr><th>Dátum</th><td>{dateSk(c.issued_at)}</td></tr>
          <tr><th>Odtlačok dokumentu</th><td className="code small">{c.doc_sha256}</td></tr>
        </tbody></table>
      </div>
      <HashCompare expected={c.doc_sha256} />
      <p className="disclaimer">Certifikát potvrdzuje, že uvedený advokát posúdil presne tento dokument z pohľadu svojho klienta, v uvedený deň.
        Nie je to záruka pre druhú zmluvnú stranu ani posúdenie jej záujmov. Zapísanie advokáta si môžete overiť v zozname advokátov na sak.sk.</p>
    </div>
  );
}

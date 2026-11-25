import { sql } from "@/lib/db";
import { BARS, dateSk, VERDICTS } from "@/lib/config";
import HashCompare from "@/components/HashCompare";

export const metadata = { title: "Potvrdenie advokáta", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const clean = decodeURIComponent(code).toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
  const [c] = await sql<{ code: string; verdict: string; contract_title: string; doc_sha256: string; issued_at: Date; revoked_at: Date | null;
    revoke_reason: string | null; lawyer: string; firm: string | null; bar: string; bar_number: string; lawyer_status: string }[]>`
    SELECT c.code, c.verdict, c.contract_title, c.doc_sha256, c.issued_at, c.revoked_at, c.revoke_reason,
           u.name AS lawyer, lp.firm, lp.bar, lp.bar_number, lp.status AS lawyer_status
    FROM certificates c JOIN users u ON u.id = c.lawyer_id JOIN lawyer_profiles lp ON lp.user_id = c.lawyer_id
    WHERE c.code = ${clean}`;
  if (!c) {
    return (
      <div className="narrow">
        <h1>Potvrdenie sa nenašlo</h1>
        <div className="alert error">Potvrdenie s kódom <span className="code">{clean}</span> neexistuje. Skontrolujte kód.</div>
      </div>
    );
  }
  return (
    <div className="narrow">
      <h1>Potvrdenie o kontrole zmluvy advokátom</h1>
      {c.revoked_at
        ? <div className="alert error">Toto potvrdenie bolo {dateSk(c.revoked_at)} zrušené a neplatí.{c.revoke_reason ? ` Dôvod: ${c.revoke_reason}.` : ""}</div>
        : <div className="alert ok">✔ Platné potvrdenie</div>}
      <div className="card">
        <dl className="kv">
          <dt>Kód</dt><dd className="code">{c.code}</dd>
          <dt>Zmluva</dt><dd>{c.contract_title}</dd>
          <dt>Záver advokáta</dt><dd>{VERDICTS[c.verdict]}</dd>
          <dt>Advokát</dt><dd>{c.lawyer}{c.firm ? `, ${c.firm}` : ""}</dd>
          <dt>Komora a ev. číslo</dt><dd>{BARS[c.bar] ?? c.bar}, {c.bar_number}</dd>
          <dt>Dátum</dt><dd>{dateSk(c.issued_at)}</dd>
          <dt>Odtlačok dokumentu</dt><dd className="code small">{c.doc_sha256}</dd>
        </dl>
      </div>
      <HashCompare expected={c.doc_sha256} />
      <p className="disclaimer">
        Potvrdenie hovorí, že uvedený advokát v uvedený deň posúdil presne tento dokument z pohľadu svojho klienta. Nie je to záruka ani právna rada pre druhú
        zmluvnú stranu a nepotvrdzuje, že zmluva je výhodná pre vás. Zápis advokáta si môžete overiť v zozname advokátov príslušnej komory.
      </p>
    </div>
  );
}

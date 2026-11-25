import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk, dayOnly, euro, JURISDICTIONS } from "@/lib/config";
import { revokeCertificate } from "@/app/actions/lawyer";
import { ConfirmSubmit } from "@/components/ClientBits";

export const metadata = { title: "Zákazky" };

export default async function Page({ searchParams }: { searchParams: Promise<{ odmietnute?: string }> }) {
  const user = await requireUser(["lawyer"]);
  const { odmietnute } = await searchParams;
  if (user.lawyerStatus !== "approved") {
    const [p] = await sql<{ status_note: string | null }[]>`SELECT status_note FROM lawyer_profiles WHERE user_id = ${user.id}`;
    return (
      <div className="narrow">
        <h1>Vitajte v Háčiku</h1>
        {user.lawyerStatus === "pending" && (
          <div className="card">
            <h2 className="mt0">Overujeme váš účet</h2>
            <p>Overíme váš zápis v zozname advokátov a kontaktujeme vás cez údaje uvedené v tomto zozname. Zvyčajne do 1 pracovného dňa.</p>
            <p className="muted small mt0">Medzitým si vyplňte <Link href="/advokat/profil">profil</Link> – klienti ho uvidia pri vašich ponukách.</p>
          </div>
        )}
        {(user.lawyerStatus === "rejected" || user.lawyerStatus === "suspended") && (
          <div className="alert error">Váš účet nie je aktívny.{p?.status_note ? ` Dôvod: ${p.status_note}` : ""} V prípade otázok nás kontaktujte.</div>
        )}
      </div>
    );
  }

  const open = await sql<{ id: string; contract_type: string | null; jurisdiction: string; traffic_light: string | null; created_at: Date; deadline: Date | null; quoted: boolean; quotes: number }[]>`
    SELECT rr.id, c.contract_type, c.jurisdiction, c.traffic_light, rr.created_at, rr.deadline,
           EXISTS (SELECT 1 FROM quotes q WHERE q.request_id = rr.id AND q.lawyer_id = ${user.id}) AS quoted,
           (SELECT count(*)::int FROM quotes q WHERE q.request_id = rr.id) AS quotes
    FROM review_requests rr JOIN checks c ON c.id = rr.check_id JOIN lawyer_profiles lp ON lp.user_id = ${user.id}
    WHERE rr.status = 'open' AND (c.jurisdiction = ANY(lp.jurisdictions) OR c.jurisdiction = 'OTHER')
    ORDER BY rr.created_at DESC LIMIT 100`;
  const mine = await sql<{ id: string; title: string; status: string; price_cents: number; assigned_at: Date | null; delivery_days: number }[]>`
    SELECT rr.id, c.title, rr.status, q.price_cents, rr.assigned_at, q.delivery_days
    FROM review_requests rr JOIN checks c ON c.id = rr.check_id JOIN quotes q ON q.id = rr.accepted_quote_id
    WHERE rr.lawyer_id = ${user.id} AND rr.status IN ('in_progress','delivered')
    ORDER BY (rr.status = 'in_progress') DESC, rr.updated_at DESC LIMIT 100`;
  const certs = await sql<{ code: string; contract_title: string; issued_at: Date; revoked_at: Date | null }[]>`
    SELECT code, contract_title, issued_at, revoked_at FROM certificates WHERE lawyer_id = ${user.id} ORDER BY issued_at DESC LIMIT 50`;
  const active = mine.filter((m) => m.status === "in_progress");
  const earned = mine.filter((m) => m.status === "delivered").reduce((s, m) => s + m.price_cents, 0);

  return (
    <>
      {odmietnute && <div className="alert ok">Zákazku ste odmietli. Klient si vyberie iného advokáta.</div>}
      <h1>Zákazky</h1>
      <div className="grid">
        <div className="card"><div className="muted small">Na spracovanie</div><div className="kpi">{active.length}</div></div>
        <div className="card"><div className="muted small">Nové požiadavky</div><div className="kpi">{open.filter((o) => !o.quoted).length}</div></div>
        <div className="card"><div className="muted small">Odmeny za dokončené posúdenia</div><div className="kpi">{euro(earned)}</div></div>
      </div>

      <h2>Moje zákazky</h2>
      {mine.length === 0 ? <p className="muted">Zatiaľ žiadne. Keď klient prijme vašu ponuku, zákazka sa objaví tu.</p> : (
        <ul className="clean card">
          {mine.map((m) => {
            const due = m.assigned_at ? new Date(m.assigned_at.getTime() + m.delivery_days * 86400000) : null;
            return (
              <li key={m.id} className="row">
                <span><Link href={`/advokat/poziadavka/${m.id}`}><strong>{m.title}</strong></Link></span>
                <span className="small">
                  {m.status === "delivered" ? <span className="badge green">odovzdané</span> : <span className="badge orange">termín {due ? dayOnly(due) : "—"}</span>} · {euro(m.price_cents)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <h2>Nové požiadavky ({open.length})</h2>
      {open.length === 0 ? <p className="muted">Momentálne nie sú otvorené žiadne požiadavky v krajinách, ktoré posudzujete. Dáme vám vedieť e-mailom.</p> : (
        <ul className="clean card">
          {open.map((o) => (
            <li key={o.id} className="row">
              <span className="row start" style={{ gap: 10 }}>
                <span className={`dot-sm ${o.traffic_light ?? ""}`} aria-hidden="true" />
                <Link href={`/advokat/poziadavka/${o.id}`}>{o.contract_type ?? "Zmluva"}</Link>
              </span>
              <span className="small muted">
                {JURISDICTIONS[o.jurisdiction]} · {dateSk(o.created_at)}{o.deadline ? ` · do ${dayOnly(o.deadline)}` : ""} · ponúk: {o.quotes}
                {o.quoted && <> · <span className="badge primary">vaša ponuka odoslaná</span></>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {certs.length > 0 && (
        <>
          <h2>Vydané potvrdenia</h2>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>Kód</th><th>Zmluva</th><th>Vydané</th><th></th></tr></thead>
              <tbody>
                {certs.map((c) => (
                  <tr key={c.code}>
                    <td className="code"><Link href={`/overenie/${c.code}`}>{c.code}</Link></td>
                    <td>{c.contract_title}</td>
                    <td>{dayOnly(c.issued_at)}</td>
                    <td>
                      {c.revoked_at ? <span className="badge red">zrušené</span> : (
                        <form action={revokeCertificate}>
                          <input type="hidden" name="code" value={c.code} />
                          <ConfirmSubmit label="Zrušiť" className="linkbtn small" confirmText="Zrušiť toto potvrdenie? Druhá strana uvidí, že už neplatí." />
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

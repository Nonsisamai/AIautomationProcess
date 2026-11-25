import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk, euro, JURISDICTIONS } from "@/lib/config";

const LIGHT: Record<string, string> = { green: "🟢", orange: "🟠", red: "🔴" };

export default async function Page() {
  const user = await requireUser(["lawyer"]);
  if (user.lawyerStatus !== "approved") {
    return (
      <>
        <h1>Účet advokáta</h1>
        {user.lawyerStatus === "rejected" ? (
          <div className="alert error">Overenie vášho účtu nebolo úspešné. Kontaktujte nás.</div>
        ) : (
          <div className="alert info">Váš účet čaká na overenie. Skontrolujeme vaše zapísanie v zozname advokátov a ozveme sa e-mailom, zvyčajne do 1 pracovného dňa.</div>
        )}
      </>
    );
  }
  const open = await sql<{ id: string; contract_type: string; jurisdiction: string; traffic_light: string; created_at: Date; quoted: boolean }[]>`
    SELECT rr.id, c.report->>'contract_type' AS contract_type, c.jurisdiction, c.traffic_light, rr.created_at,
           EXISTS (SELECT 1 FROM quotes q WHERE q.request_id = rr.id AND q.lawyer_id = ${user.id}) AS quoted
    FROM review_requests rr JOIN checks c ON c.id = rr.check_id JOIN lawyer_profiles lp ON lp.user_id = ${user.id}
    WHERE rr.status = 'open' AND (c.jurisdiction = ANY(lp.jurisdictions) OR c.jurisdiction = 'OTHER')
    ORDER BY rr.created_at DESC LIMIT 100`;
  const mine = await sql<{ id: string; title: string; status: string; price_cents: number; created_at: Date }[]>`
    SELECT rr.id, c.title, rr.status, q.price_cents, rr.created_at
    FROM review_requests rr JOIN checks c ON c.id = rr.check_id JOIN quotes q ON q.id = rr.accepted_quote_id
    WHERE rr.lawyer_id = ${user.id} AND rr.status IN ('in_progress','delivered')
    ORDER BY rr.created_at DESC`;
  return (
    <>
      <h1>Pre advokáta</h1>
      <h2>Moje zákazky</h2>
      {mine.length === 0 ? <p className="muted">Zatiaľ žiadne prijaté ponuky.</p> : (
        <ul className="clean card">
          {mine.map((m) => (
            <li key={m.id} className="row">
              <Link href={`/advokat/poziadavka/${m.id}`}>{m.title}</Link>
              <span className="small">{m.status === "delivered" ? "✔ odovzdané" : "▶ na spracovanie"} · {euro(m.price_cents)}</span>
            </li>
          ))}
        </ul>
      )}
      <h2>Nové požiadavky ({open.length})</h2>
      {open.length === 0 ? <p className="muted">Momentálne nie sú otvorené žiadne požiadavky vo vašich krajinách.</p> : (
        <ul className="clean card">
          {open.map((o) => (
            <li key={o.id} className="row">
              <span>{LIGHT[o.traffic_light] ?? "⚪"} <Link href={`/advokat/poziadavka/${o.id}`}>{o.contract_type ?? "Zmluva"}</Link></span>
              <span className="small muted">{JURISDICTIONS[o.jurisdiction]} · {dateSk(o.created_at)}{o.quoted ? " · ponuka odoslaná" : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

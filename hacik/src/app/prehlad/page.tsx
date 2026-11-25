import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { config, dayOnly, JURISDICTIONS, REQUEST_STATUS } from "@/lib/config";

export const metadata = { title: "Prehľad" };

type Row = {
  id: string; title: string; jurisdiction: string; status: string; traffic_light: string | null; contract_type: string | null;
  created_at: Date; rr_status: string | null; quotes: number;
};

const LIGHT_LABEL: Record<string, string> = { green: "nízke riziko", orange: "stredné riziko", red: "vysoké riziko" };

export default async function Page({ searchParams }: { searchParams: Promise<{ vymazane?: string }> }) {
  const user = await requireUser(["client"]);
  const { vymazane } = await searchParams;
  const rows = await sql<Row[]>`
    SELECT c.id, c.title, c.jurisdiction, c.status, c.traffic_light, c.contract_type, c.created_at, rr.status AS rr_status,
           (SELECT count(*)::int FROM quotes q WHERE q.request_id = rr.id) AS quotes
    FROM checks c LEFT JOIN review_requests rr ON rr.check_id = c.id
    WHERE c.user_id = ${user.id} ORDER BY c.created_at DESC LIMIT 200`;
  const [{ used }] = await sql<{ used: number }[]>`
    SELECT count(*)::int AS used FROM checks WHERE user_id = ${user.id} AND created_at > now() - interval '24 hours' AND status <> 'failed'`;
  const actions = rows.filter((r) => (r.rr_status === "open" && r.quotes > 0) || r.rr_status === "awaiting_payment");

  return (
    <>
      {vymazane && <div className="alert ok">Zmluva a jej analýza boli vymazané.</div>}
      <div className="row">
        <div>
          <h1 className="mt0" style={{ marginBottom: 4 }}>Dobrý deň, {user.name.split(" ")[0]}</h1>
          <p className="muted mt0">Dnes máte k dispozícii ešte {Math.max(0, config.freeChecksPerDay - used)} z {config.freeChecksPerDay} bezplatných kontrol.</p>
        </div>
        <Link className="btn" href="/kontrola/nova">+ Nová kontrola</Link>
      </div>

      {actions.length > 0 && (
        <div className="card" style={{ borderColor: "var(--accent)" }}>
          <h2 className="mt0">Čaká na vás</h2>
          <ul className="clean">
            {actions.map((r) => (
              <li key={r.id} className="row">
                <span>{r.rr_status === "awaiting_payment" ? "Dokončite výber advokáta" : `Máte ${r.quotes} ${r.quotes === 1 ? "ponuku" : r.quotes < 5 ? "ponuky" : "ponúk"} od advokátov`}: <strong>{r.title}</strong></span>
                <Link className="btn small" href={`/kontrola/${r.id}#advokat`}>Otvoriť</Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2>Moje zmluvy</h2>
      {rows.length === 0 ? (
        <div className="card center">
          <p>Zatiaľ ste nekontrolovali žiadnu zmluvu.</p>
          <Link className="btn" href="/kontrola/nova">Skontrolovať prvú zmluvu</Link>
          <p className="small muted" style={{ marginTop: 12 }}>Chcete najprv vidieť, ako výsledok vyzerá? <Link href="/ukazka">Pozrite si ukážku</Link>.</p>
        </div>
      ) : (
        <ul className="clean card">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="row">
                <span className="row start" style={{ gap: 10 }}>
                  <span className={`dot-sm ${r.traffic_light ?? ""}`} aria-hidden="true" />
                  <Link href={`/kontrola/${r.id}`}><strong>{r.title}</strong></Link>
                </span>
                <span className="small muted">{dayOnly(r.created_at)}</span>
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                {JURISDICTIONS[r.jurisdiction]}
                {r.status === "done" && r.traffic_light && <> · {LIGHT_LABEL[r.traffic_light]}</>}
                {(r.status === "queued" || r.status === "processing") && <> · analyzuje sa…</>}
                {r.status === "failed" && <> · analýza zlyhala</>}
                {r.rr_status && r.rr_status !== "cancelled" && <> · {REQUEST_STATUS[r.rr_status]}</>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { BARS, dateSk, euro, features, JURISDICTIONS, REQUEST_STATUS } from "@/lib/config";
import { adminRefund, setLawyerStatus } from "@/app/actions/admin";
import { ConfirmSubmit } from "@/components/ClientBits";

export const metadata = { title: "Administrácia" };

// Odhad ceny AI (Claude Opus 5.5: 4 $ / 1M vstupných, 20 $ / 1M výstupných tokenov). Overte aktuálny cenník.
const USD_IN = 4 / 1e6;
const USD_OUT = 20 / 1e6;

export default async function Page({ searchParams }: { searchParams: Promise<{ sprava?: string }> }) {
  await requireUser(["admin"]);
  const { sprava } = await searchParams;
  const [s] = await sql<{
    clients: number; clients7: number; lawyers_ok: number; lawyers_pending: number;
    checks_today: number; checks7: number; checks30: number; failed7: number; in_queue: number;
    req_open: number; req_active: number; req_done: number; conv: number;
    fees_cents: number; refunds_cents: number; lawyer_value_cents: number;
    tin30: number; tout30: number; avg_secs: number | null;
  }[]>`
    SELECT
      (SELECT count(*)::int FROM users WHERE role = 'client') AS clients,
      (SELECT count(*)::int FROM users WHERE role = 'client' AND created_at > now() - interval '7 days') AS clients7,
      (SELECT count(*)::int FROM lawyer_profiles WHERE status = 'approved') AS lawyers_ok,
      (SELECT count(*)::int FROM lawyer_profiles WHERE status = 'pending') AS lawyers_pending,
      (SELECT count(*)::int FROM checks WHERE created_at >= date_trunc('day', now())) AS checks_today,
      (SELECT count(*)::int FROM checks WHERE created_at > now() - interval '7 days') AS checks7,
      (SELECT count(*)::int FROM checks WHERE created_at > now() - interval '30 days') AS checks30,
      (SELECT count(*)::int FROM checks WHERE status = 'failed' AND created_at > now() - interval '7 days') AS failed7,
      (SELECT count(*)::int FROM checks WHERE status IN ('queued','processing')) AS in_queue,
      (SELECT count(*)::int FROM review_requests WHERE status = 'open') AS req_open,
      (SELECT count(*)::int FROM review_requests WHERE status IN ('awaiting_payment','in_progress')) AS req_active,
      (SELECT count(*)::int FROM review_requests WHERE status = 'delivered') AS req_done,
      (SELECT CASE WHEN count(*) = 0 THEN 0 ELSE round(100.0 * count(rr.id) / count(*))::int END
         FROM checks c LEFT JOIN review_requests rr ON rr.check_id = c.id WHERE c.status = 'done') AS conv,
      (SELECT coalesce(sum(platform_fee_cents), 0)::int FROM review_requests WHERE paid_at IS NOT NULL) AS fees_cents,
      (SELECT coalesce(sum(platform_fee_cents), 0)::int FROM review_requests WHERE refunded_at IS NOT NULL) AS refunds_cents,
      (SELECT coalesce(sum(q.price_cents), 0)::int FROM review_requests rr JOIN quotes q ON q.id = rr.accepted_quote_id WHERE rr.status IN ('in_progress','delivered')) AS lawyer_value_cents,
      (SELECT coalesce(sum(input_tokens), 0)::bigint FROM checks WHERE created_at > now() - interval '30 days') AS tin30,
      (SELECT coalesce(sum(output_tokens), 0)::bigint FROM checks WHERE created_at > now() - interval '30 days') AS tout30,
      (SELECT avg(extract(epoch FROM completed_at - created_at))::int FROM checks WHERE status = 'done' AND created_at > now() - interval '7 days') AS avg_secs`;
  const aiCost30 = Number(s.tin30) * USD_IN + Number(s.tout30) * USD_OUT;
  const lawyers = await sql<{ user_id: string; name: string; email: string; phone: string | null; bar: string; bar_number: string; firm: string | null; city: string | null; jurisdictions: string[]; status: string; created_at: Date }[]>`
    SELECT lp.user_id, u.name, u.email, lp.phone, lp.bar, lp.bar_number, lp.firm, lp.city, lp.jurisdictions, lp.status, u.created_at
    FROM lawyer_profiles lp JOIN users u ON u.id = lp.user_id
    ORDER BY (lp.status = 'pending') DESC, u.created_at DESC LIMIT 200`;
  const requests = await sql<{ id: string; status: string; contract_type: string | null; jurisdiction: string; created_at: Date; paid_at: Date | null; refunded_at: Date | null; platform_fee_cents: number; quotes: number }[]>`
    SELECT rr.id, rr.status, c.contract_type, c.jurisdiction, rr.created_at, rr.paid_at, rr.refunded_at, rr.platform_fee_cents,
           (SELECT count(*)::int FROM quotes q WHERE q.request_id = rr.id) AS quotes
    FROM review_requests rr JOIN checks c ON c.id = rr.check_id ORDER BY rr.created_at DESC LIMIT 30`;

  return (
    <>
      <h1>Prehľad prevádzky</h1>
      {sprava && <div className="alert neutral">{sprava}</div>}
      <div className="card soft small">
        <strong>Stav služieb:</strong>{" "}
        AI <span className={`badge ${features.ai() ? "green" : "red"}`}>{features.ai() ? "zapnutá" : "chýba ANTHROPIC_API_KEY"}</span>{" "}
        Platby <span className={`badge ${features.stripe() ? (features.stripeTest() ? "orange" : "green") : ""}`}>{features.stripe() ? (features.stripeTest() ? "testovací režim" : "ostré") : "vypnuté (pilot)"}</span>{" "}
        E-maily <span className={`badge ${features.email() ? "green" : ""}`}>{features.email() ? "zapnuté" : "vypnuté – len upozornenia v aplikácii"}</span>{" "}
        Údržba <span className={`badge ${process.env.CRON_SECRET ? "green" : "red"}`}>{process.env.CRON_SECRET ? "zapnutá" : "chýba CRON_SECRET"}</span>
      </div>

      <div className="grid">
        <div className="card"><div className="muted small">Klienti (nových za 7 dní)</div><div className="kpi">{s.clients} <span className="small muted">+{s.clients7}</span></div></div>
        <div className="card"><div className="muted small">AI kontroly dnes / 7 dní / 30 dní</div><div className="kpi">{s.checks_today} / {s.checks7} / {s.checks30}</div></div>
        <div className="card"><div className="muted small">Konverzia na advokáta</div><div className="kpi">{s.conv} %</div><div className="small muted">z dokončených analýz</div></div>
        <div className="card"><div className="muted small">Odhad nákladov na AI (30 dní)</div><div className="kpi">${aiCost30.toFixed(2)}</div><div className="small muted">{s.checks30 ? `≈ $${(aiCost30 / s.checks30).toFixed(3)} na kontrolu` : ""}</div></div>
        <div className="card"><div className="muted small">Uhradené poplatky platformy</div><div className="kpi">{euro(s.fees_cents)}</div><div className="small muted">vrátené {euro(s.refunds_cents)}</div></div>
        <div className="card"><div className="muted small">Hodnota zákaziek advokátov</div><div className="kpi">{euro(s.lawyer_value_cents)}</div></div>
        <div className="card"><div className="muted small">Požiadavky: otvorené / v práci / hotové</div><div className="kpi">{s.req_open} / {s.req_active} / {s.req_done}</div></div>
        <div className="card"><div className="muted small">Fronta · zlyhané (7 dní) · priem. čas</div><div className="kpi">{s.in_queue} · {s.failed7} · {s.avg_secs ? `${Math.round(s.avg_secs)} s` : "—"}</div></div>
      </div>

      <h2>Advokáti {s.lawyers_pending > 0 && <span className="badge orange">{s.lawyers_pending} čaká</span>}</h2>
      <div className="card soft small">
        <strong>Postup overenia:</strong> 1) nájdite advokáta v zozname advokátov komory (SAK: sak.sk) podľa mena a evidenčného čísla,
        2) zavolajte alebo napíšte na kontakt uvedený <em>v zozname komory</em> (nie na kontakt z registrácie) a overte, že sa registroval naozaj on,
        3) až potom schváľte. Tým zabránite zneužitiu mena skutočného advokáta.
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Advokát</th><th>Komora, ev. č.</th><th>Krajiny</th><th>Stav</th><th></th></tr></thead>
          <tbody>
            {lawyers.map((l) => (
              <tr key={l.user_id}>
                <td><strong>{l.name}</strong><br /><span className="small muted">{l.email}{l.phone ? ` · ${l.phone}` : ""}{l.firm ? ` · ${l.firm}` : ""}{l.city ? ` · ${l.city}` : ""}<br />registrácia {dateSk(l.created_at)}</span></td>
                <td>{BARS[l.bar] ?? l.bar}<br />{l.bar_number}</td>
                <td>{l.jurisdictions.join(", ")}</td>
                <td><span className={`badge ${l.status === "approved" ? "green" : l.status === "pending" ? "orange" : "red"}`}>{l.status}</span></td>
                <td>
                  <form action={setLawyerStatus} className="stack" style={{ gap: 6 }}>
                    <input type="hidden" name="user_id" value={l.user_id} />
                    <input type="text" name="note" placeholder="poznámka / dôvod" maxLength={300} />
                    <div className="row start" style={{ gap: 6 }}>
                      {l.status !== "approved" && <button className="btn small" name="status" value="approved">Schváliť</button>}
                      {l.status === "pending" && <button className="btn secondary small" name="status" value="rejected">Zamietnuť</button>}
                      {l.status === "approved" && <button className="btn secondary small" name="status" value="suspended">Pozastaviť</button>}
                    </div>
                  </form>
                </td>
              </tr>
            ))}
            {lawyers.length === 0 && <tr><td colSpan={5} className="muted">Zatiaľ sa neregistroval žiadny advokát. Pošlite im odkaz /registracia?rola=advokat</td></tr>}
          </tbody>
        </table>
      </div>

      <h2>Posledné požiadavky na advokáta</h2>
      <p className="small muted">Kvôli ochrane údajov tu nevidíte obsah zmlúv ani mená klientov.</p>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Zmluva</th><th>Stav</th><th>Ponuky</th><th>Poplatok</th><th></th></tr></thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>{r.contract_type ?? "Zmluva"}<br /><span className="small muted">{JURISDICTIONS[r.jurisdiction]} · {dateSk(r.created_at)}</span></td>
                <td>{REQUEST_STATUS[r.status]}</td>
                <td>{r.quotes}</td>
                <td>{r.paid_at ? (r.refunded_at ? "vrátený" : euro(r.platform_fee_cents)) : "—"}</td>
                <td>
                  {r.paid_at && !r.refunded_at && (
                    <form action={adminRefund}>
                      <input type="hidden" name="request_id" value={r.id} />
                      <ConfirmSubmit label="Vrátiť poplatok" className="linkbtn small" confirmText="Vrátiť klientovi poplatok platformy?" />
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {requests.length === 0 && <tr><td colSpan={5} className="muted">Zatiaľ žiadne.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="small muted">Používateľov, obnovu hesla a potvrdenia spravujete v sekcii <Link href="/admin/pouzivatelia">Používatelia</Link>.</p>
    </>
  );
}

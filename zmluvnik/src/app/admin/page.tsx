import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk } from "@/lib/config";
import { isUuid } from "@/lib/util";

async function setStatus(form: FormData) {
  "use server";
  await requireUser(["admin"]);
  const id = String(form.get("user_id"));
  const status = form.get("status") === "approved" ? "approved" : "rejected";
  if (!isUuid(id)) return;
  await sql`UPDATE lawyer_profiles SET status = ${status}, approved_at = ${status === "approved" ? new Date() : null} WHERE user_id = ${id}`;
  revalidatePath("/admin");
}

export default async function Page() {
  await requireUser(["admin"]);
  const lawyers = await sql<{ user_id: string; name: string; email: string; sak_number: string; bar: string; firm: string | null; jurisdictions: string[]; status: string; created_at: Date }[]>`
    SELECT lp.user_id, u.name, u.email, lp.sak_number, lp.bar, lp.firm, lp.jurisdictions, lp.status, u.created_at
    FROM lawyer_profiles lp JOIN users u ON u.id = lp.user_id ORDER BY (lp.status = 'pending') DESC, u.created_at DESC`;
  const [stats] = await sql<{ users: number; checks: number; requests: number; delivered: number; paid_cents: number }[]>`
    SELECT (SELECT count(*)::int FROM users WHERE role = 'client') AS users,
           (SELECT count(*)::int FROM checks) AS checks,
           (SELECT count(*)::int FROM review_requests) AS requests,
           (SELECT count(*)::int FROM review_requests WHERE status = 'delivered') AS delivered,
           (SELECT coalesce(sum(platform_fee_cents),0)::int FROM review_requests WHERE paid_at IS NOT NULL) AS paid_cents`;
  return (
    <>
      <h1>Administrácia</h1>
      <div className="grid">
        <div className="card">Klienti<br /><strong>{stats.users}</strong></div>
        <div className="card">AI kontroly<br /><strong>{stats.checks}</strong></div>
        <div className="card">Požiadavky na advokáta<br /><strong>{stats.requests}</strong> (hotové {stats.delivered})</div>
        <div className="card">Uhradené poplatky<br /><strong>{(stats.paid_cents / 100).toFixed(2)} €</strong></div>
      </div>
      <h2>Advokáti</h2>
      <p className="small muted">Pred schválením overte zápis v zozname advokátov (sak.sk, cak.cz…) a zhodu mena.</p>
      <div className="card" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Meno</th><th>Ev. č.</th><th>Krajiny</th><th>Stav</th><th></th></tr></thead>
          <tbody>
            {lawyers.map((l) => (
              <tr key={l.user_id}>
                <td>{l.name}<br /><span className="small muted">{l.email}{l.firm ? ` · ${l.firm}` : ""} · {dateSk(l.created_at)}</span></td>
                <td>{l.bar} {l.sak_number}</td>
                <td>{l.jurisdictions.join(", ")}</td>
                <td>{l.status}</td>
                <td>
                  <form action={setStatus} className="row">
                    <input type="hidden" name="user_id" value={l.user_id} />
                    <button className="btn" name="status" value="approved">Schváliť</button>
                    <button className="btn secondary" name="status" value="rejected">Zamietnuť</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

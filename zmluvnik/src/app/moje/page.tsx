import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk, JURISDICTIONS } from "@/lib/config";

const LIGHT: Record<string, string> = { green: "🟢", orange: "🟠", red: "🔴" };

export default async function Page() {
  const user = await requireUser(["client"]);
  const rows = await sql<{ id: string; title: string; jurisdiction: string; traffic_light: string | null; created_at: Date; status: string | null }[]>`
    SELECT c.id, c.title, c.jurisdiction, c.traffic_light, c.created_at, rr.status
    FROM checks c LEFT JOIN review_requests rr ON rr.check_id = c.id
    WHERE c.user_id = ${user.id} ORDER BY c.created_at DESC`;
  return (
    <>
      <div className="row"><h1>Moje zmluvy</h1><Link className="btn" href="/kontrola/nova">Nová kontrola</Link></div>
      {rows.length === 0 ? (
        <p className="muted">Zatiaľ nemáte žiadnu zmluvu. <Link href="/kontrola/nova">Skontrolujte prvú.</Link></p>
      ) : (
        <ul className="clean card">
          {rows.map((r) => (
            <li key={r.id} className="row">
              <span>{LIGHT[r.traffic_light ?? ""] ?? "⚪"} <Link href={`/kontrola/${r.id}`}>{r.title}</Link></span>
              <span className="small muted">{JURISDICTIONS[r.jurisdiction]} · {dateSk(r.created_at)}{r.status && r.status !== "cancelled" ? " · advokát" : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

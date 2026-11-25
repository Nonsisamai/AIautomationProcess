import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk } from "@/lib/config";
import { markAllRead } from "@/app/actions/account";

export const metadata = { title: "Upozornenia" };

export default async function Page() {
  const user = await requireUser();
  const rows = await sql<{ id: string; title: string; body: string | null; link: string | null; read_at: Date | null; created_at: Date }[]>`
    SELECT id, title, body, link, read_at, created_at FROM notifications WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 100`;
  return (
    <div className="narrow">
      <div className="row">
        <h1 className="mt0">Upozornenia</h1>
        {user.unread > 0 && <form action={markAllRead}><button className="btn secondary small">Označiť všetko ako prečítané</button></form>}
      </div>
      {rows.length === 0 ? <p className="muted">Zatiaľ nemáte žiadne upozornenia.</p> : (
        <ul className="clean card">
          {rows.map((n) => (
            <li key={n.id}>
              <div className="row">
                <span>{!n.read_at && <span className="badge primary" style={{ marginRight: 8 }}>nové</span>}{n.link ? <Link href={n.link}>{n.title}</Link> : n.title}</span>
                <span className="small muted">{dateSk(n.created_at)}</span>
              </div>
              {n.body && <p className="small muted" style={{ margin: "4px 0 0" }}>{n.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk } from "@/lib/config";
import { adminResetLink, adminRevokeCertificate } from "@/app/actions/admin";
import { ConfirmSubmit } from "@/components/ClientBits";

export const metadata = { title: "Používatelia" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; odkaz?: string; chyba?: string }> }) {
  await requireUser(["admin"]);
  const { q = "", odkaz, chyba } = await searchParams;
  const term = q.trim().toLowerCase();
  const users = term
    ? await sql<{ id: string; email: string; name: string; role: string; created_at: Date; last_login_at: Date | null; checks: number }[]>`
        SELECT u.id, u.email, u.name, u.role, u.created_at, u.last_login_at, (SELECT count(*)::int FROM checks c WHERE c.user_id = u.id) AS checks
        FROM users u WHERE u.email ILIKE ${"%" + term + "%"} OR u.name ILIKE ${"%" + term + "%"} ORDER BY u.created_at DESC LIMIT 50`
    : [];
  const certs = await sql<{ code: string; contract_title: string; issued_at: Date; revoked_at: Date | null; lawyer: string }[]>`
    SELECT c.code, c.contract_title, c.issued_at, c.revoked_at, u.name AS lawyer FROM certificates c JOIN users u ON u.id = c.lawyer_id
    ORDER BY c.issued_at DESC LIMIT 30`;
  return (
    <>
      <h1>Používatelia</h1>
      <form className="card row start" method="get">
        <input type="text" name="q" defaultValue={q} placeholder="E-mail alebo meno" style={{ maxWidth: 360 }} />
        <button className="btn">Hľadať</button>
      </form>
      {chyba && <div className="alert error">Používateľ sa nenašiel.</div>}
      {odkaz && (
        <div className="alert ok">
          Odkaz na obnovu hesla (platí 1 hodinu, pošlite ho používateľovi bezpečnou cestou):<br />
          <span className="code">{odkaz}</span>
        </div>
      )}
      {term && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Používateľ</th><th>Rola</th><th>Kontroly</th><th>Posledné prihlásenie</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong><br /><span className="small muted">{u.email} · od {dateSk(u.created_at)}</span></td>
                  <td>{u.role}</td>
                  <td>{u.checks}</td>
                  <td>{u.last_login_at ? dateSk(u.last_login_at) : "—"}</td>
                  <td>
                    <form action={adminResetLink}>
                      <input type="hidden" name="email" value={u.email} />
                      <button className="linkbtn small">Vytvoriť odkaz na obnovu hesla</button>
                    </form>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={5} className="muted">Nič sa nenašlo.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <h2>Vydané potvrdenia</h2>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Kód</th><th>Zmluva</th><th>Advokát</th><th>Vydané</th><th></th></tr></thead>
          <tbody>
            {certs.map((c) => (
              <tr key={c.code}>
                <td className="code">{c.code}</td>
                <td>{c.contract_title}</td>
                <td>{c.lawyer}</td>
                <td>{dateSk(c.issued_at)}</td>
                <td>{c.revoked_at ? <span className="badge red">zrušené</span> : (
                  <form action={adminRevokeCertificate}>
                    <input type="hidden" name="code" value={c.code} />
                    <ConfirmSubmit label="Zrušiť" className="linkbtn small" confirmText="Zrušiť potvrdenie? (napr. ak advokát prestal byť advokátom)" />
                  </form>
                )}</td>
              </tr>
            ))}
            {certs.length === 0 && <tr><td colSpan={5} className="muted">Zatiaľ žiadne.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

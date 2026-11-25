import { requireUser } from "@/lib/auth";
import { NameForm, PasswordForm, DeleteForm } from "@/components/AccountForms";

export const metadata = { title: "Účet" };

export default async function Page() {
  const user = await requireUser();
  return (
    <div className="narrow">
      <h1>Môj účet</h1>
      <p className="muted">{user.email}</p>
      <NameForm name={user.name} />
      <PasswordForm />
      <div className="card">
        <h2 className="mt0">Moje údaje</h2>
        <p className="muted mt0">Stiahnite si všetky svoje údaje vrátane analýz a správ v strojovo čitateľnom formáte (JSON).</p>
        <a className="btn secondary" href="/api/export">Stiahnuť moje údaje</a>
      </div>
      <DeleteForm />
    </div>
  );
}

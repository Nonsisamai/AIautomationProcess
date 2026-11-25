import Link from "next/link";
import { getUser } from "@/lib/auth";
import { ClaimAdminForm } from "@/components/AuthForms";

export const metadata = { title: "Prvé nastavenie" };

export default async function Page({ searchParams }: { searchParams: Promise<{ kod?: string }> }) {
  const user = await getUser();
  const { kod } = await searchParams;
  return (
    <div className="narrow">
      <h1>Prvé nastavenie administrátora</h1>
      {!user ? (
        <p>Najprv si <Link href={`/registracia`}>vytvorte bežný účet</Link> alebo sa <Link href={`/prihlasenie?next=${encodeURIComponent(`/admin/setup?kod=${kod ?? ""}`)}`}>prihláste</Link>, potom otvorte tento odkaz znova.</p>
      ) : (
        <>
          <p className="muted">Prihlásený účet <strong>{user.email}</strong> sa stane administrátorom. Funguje to len raz – kým neexistuje žiadny administrátor.</p>
          <ClaimAdminForm token={kod ?? ""} />
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Registrácia" };

export default async function Page({ searchParams }: { searchParams: Promise<{ rola?: string }> }) {
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  const { rola } = await searchParams;
  return (
    <div className="narrow" style={{ margin: "0 auto" }}>
      <h1>Vytvorenie účtu</h1>
      <p className="muted">Registrácia je zadarmo. Nepotrebujeme platobnú kartu.</p>
      <RegisterForm initialRole={rola === "advokat" ? "lawyer" : "client"} />
      <p className="muted center">Už máte účet? <Link href="/prihlasenie">Prihláste sa</Link></p>
    </div>
  );
}

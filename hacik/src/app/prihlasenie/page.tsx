import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Prihlásenie" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  const { next } = await searchParams;
  return (
    <div className="xnarrow" style={{ margin: "0 auto" }}>
      <h1>Prihlásenie</h1>
      <LoginForm next={next} />
      <p className="muted center">Nemáte účet? <Link href="/registracia">Zaregistrujte sa</Link></p>
    </div>
  );
}

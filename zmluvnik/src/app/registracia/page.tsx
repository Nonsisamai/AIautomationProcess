import Link from "next/link";
import RegisterForm from "@/components/RegisterForm";

export default async function Page({ searchParams }: { searchParams: Promise<{ rola?: string }> }) {
  const { rola } = await searchParams;
  return (
    <div style={{ maxWidth: 520 }}>
      <h1>Registrácia</h1>
      <RegisterForm initialRole={rola === "advokat" ? "lawyer" : "client"} />
      <p className="muted">Už máte účet? <Link href="/prihlasenie">Prihláste sa</Link>.</p>
    </div>
  );
}

import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Nové heslo" };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <div className="xnarrow" style={{ margin: "0 auto" }}>
      <h1>Nastavenie nového hesla</h1>
      {t ? <ResetForm token={t} /> : <div className="alert error">Odkaz je neúplný. Požiadajte o nový.</div>}
    </div>
  );
}

import { ForgotForm } from "@/components/AuthForms";

export const metadata = { title: "Zabudnuté heslo" };

export default function Page() {
  return (
    <div className="xnarrow" style={{ margin: "0 auto" }}>
      <h1>Zabudnuté heslo</h1>
      <p className="muted">Pošleme vám odkaz, cez ktorý si nastavíte nové heslo.</p>
      <ForgotForm />
    </div>
  );
}

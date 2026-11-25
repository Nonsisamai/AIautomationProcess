import { redirect } from "next/navigation";

export const metadata = { title: "Overiť potvrdenie advokáta" };

async function go(form: FormData) {
  "use server";
  const code = String(form.get("code") ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
  if (code) redirect(`/overenie/${code}`);
}

export default function Page() {
  return (
    <div className="xnarrow" style={{ margin: "0 auto" }}>
      <h1>Overiť potvrdenie advokáta</h1>
      <p className="muted">Zadajte kód potvrdenia, ktorý vám poslala druhá strana, napríklad HK-ABCD-EFGH-JKLM.</p>
      <form action={go} className="card form">
        <label>Kód potvrdenia<input type="text" name="code" required placeholder="HK-XXXX-XXXX-XXXX" autoCapitalize="characters" /></label>
        <button className="btn">Overiť</button>
      </form>
    </div>
  );
}

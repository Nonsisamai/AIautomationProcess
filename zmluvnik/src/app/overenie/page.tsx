import { redirect } from "next/navigation";

async function go(form: FormData) {
  "use server";
  const code = String(form.get("code") ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (code) redirect(`/overenie/${code}`);
}

export default function Page() {
  return (
    <div style={{ maxWidth: 520 }}>
      <h1>Overiť certifikát zmluvy</h1>
      <p className="muted">Zadajte kód certifikátu, ktorý vám poslala druhá strana (napr. ZM-ABCD-EFGH-JKLM).</p>
      <form action={go} className="card stack">
        <label>Kód certifikátu<input type="text" name="code" required placeholder="ZM-XXXX-XXXX-XXXX" /></label>
        <button className="btn">Overiť</button>
      </form>
    </div>
  );
}

"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { register } from "@/app/actions/auth";
import { JURISDICTIONS } from "@/lib/config";

export default function RegisterForm({ initialRole }: { initialRole: "client" | "lawyer" }) {
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState(initialRole);
  return (
    <form action={action} className="stack card">
      {state?.error && <div className="alert error">{state.error}</div>}
      <label>Som
        <select name="role" value={role} onChange={(e) => setRole(e.target.value as "client" | "lawyer")}>
          <option value="client">Chcem skontrolovať zmluvu</option>
          <option value="lawyer">Advokát / advokátka</option>
        </select>
      </label>
      <label>Meno a priezvisko<input type="text" name="name" required autoComplete="name" /></label>
      <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
      <label>Heslo <span className="hint">aspoň 10 znakov</span>
        <input type="password" name="password" required minLength={10} autoComplete="new-password" />
      </label>

      {role === "lawyer" && (
        <>
          <label>Advokátska komora
            <select name="bar" defaultValue="SAK">
              <option value="SAK">Slovenská advokátska komora</option>
              <option value="CAK">Česká advokátní komora</option>
              <option value="RAK">Rechtsanwaltskammer (DE)</option>
              <option value="OERAK">Österreichischer Rechtsanwaltskammertag</option>
            </select>
          </label>
          <label>Evidenčné číslo advokáta<input type="text" name="sak_number" required /></label>
          <label>Kancelária <span className="hint">nepovinné</span><input type="text" name="firm" /></label>
          <fieldset className="card" style={{ margin: 0 }}>
            <legend><strong>Právo ktorých krajín posudzujete</strong></legend>
            {Object.entries(JURISDICTIONS).filter(([k]) => k !== "OTHER").map(([k, v]) => (
              <label key={k} className="check"><input type="checkbox" name="jurisdictions" value={k} defaultChecked={k === "SK"} />{v}</label>
            ))}
          </fieldset>
          <label className="check">
            <input type="checkbox" name="lawyer_terms" required />
            <span>Potvrdzujem, že som zapísaný/á v zozname advokátov, mám platné poistenie zodpovednosti za škodu
              a beriem na vedomie, že platforma mi nesprostredkúva klientov za províziu – odmenu si dohadujem a fakturujem klientovi sám/sama.</span>
          </label>
        </>
      )}

      <label className="check">
        <input type="checkbox" name="terms" required />
        <span>Súhlasím s <Link href="/podmienky" target="_blank">obchodnými podmienkami</Link> a beriem na vedomie <Link href="/ochrana-udajov" target="_blank">zásady ochrany osobných údajov</Link>.</span>
      </label>
      <button className="btn" disabled={pending}>{pending ? "Vytváram účet…" : "Vytvoriť účet"}</button>
    </form>
  );
}

"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { claimAdmin, forgotPassword, login, register, resetPassword } from "@/app/actions/auth";
import { BARS, JURISDICTIONS } from "@/lib/labels";

function Msg({ state }: { state: { error?: string; ok?: string } | undefined }) {
  if (state?.error) return <div className="alert error" role="alert">{state.error}</div>;
  if (state?.ok) return <div className="alert ok" role="status">{state.ok}</div>;
  return null;
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="card form">
      <Msg state={state} />
      {next && <input type="hidden" name="next" value={next} />}
      <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
      <label>Heslo<input type="password" name="password" required autoComplete="current-password" /></label>
      <button className="btn block" disabled={pending}>{pending ? "Prihlasujem…" : "Prihlásiť sa"}</button>
      <p className="small center" style={{ margin: 0 }}><Link href="/zabudnute-heslo">Zabudli ste heslo?</Link></p>
    </form>
  );
}

export function RegisterForm({ initialRole }: { initialRole: "client" | "lawyer" }) {
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState(initialRole);
  return (
    <form action={action} className="card form">
      <Msg state={state} />
      <div className="tabs" style={{ gridTemplateColumns: "1fr 1fr" }} role="group" aria-label="Typ účtu">
        <button type="button" aria-pressed={role === "client"} onClick={() => setRole("client")}>Chcem skontrolovať zmluvu</button>
        <button type="button" aria-pressed={role === "lawyer"} onClick={() => setRole("lawyer")}>Som advokát / advokátka</button>
      </div>
      <input type="hidden" name="role" value={role} />
      <label>Meno a priezvisko<input type="text" name="name" required autoComplete="name" /></label>
      <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
      <label>Heslo <span className="hint">aspoň 10 znakov</span>
        <input type="password" name="password" required minLength={10} autoComplete="new-password" />
      </label>

      {role === "lawyer" && (
        <>
          <label>Advokátska komora
            <select name="bar" defaultValue="SAK">
              {Object.entries(BARS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Evidenčné číslo advokáta<input type="text" name="bar_number" required /></label>
          <label>Telefón <span className="hint">overujeme ho podľa zoznamu advokátov</span><input type="tel" name="phone" required autoComplete="tel" /></label>
          <label>Advokátska kancelária <span className="hint">nepovinné</span><input type="text" name="firm" /></label>
          <label>Mesto <span className="hint">nepovinné</span><input type="text" name="city" /></label>
          <fieldset>
            <legend>Právo ktorých krajín posudzujete</legend>
            {Object.entries(JURISDICTIONS).filter(([k]) => k !== "OTHER").map(([k, v]) => (
              <label key={k} className="check"><input type="checkbox" name="jurisdictions" value={k} defaultChecked={k === "SK"} />{v}</label>
            ))}
          </fieldset>
          <label className="check">
            <input type="checkbox" name="lawyer_terms" required />
            <span>Som zapísaný/á v zozname advokátov, mám platné poistenie zodpovednosti a súhlasím s <Link href="/podmienky-advokati" target="_blank">podmienkami pre advokátov</Link>.
              Beriem na vedomie, že platforma si neberie žiadnu časť mojej odmeny – odmenu dohadujem a fakturujem klientovi sám/sama.</span>
          </label>
        </>
      )}

      <label className="check">
        <input type="checkbox" name="terms" required />
        <span>Súhlasím s <Link href="/podmienky" target="_blank">obchodnými podmienkami</Link> a beriem na vedomie <Link href="/ochrana-udajov" target="_blank">zásady ochrany osobných údajov</Link>.</span>
      </label>
      <button className="btn block" disabled={pending}>{pending ? "Vytváram účet…" : "Vytvoriť účet"}</button>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPassword, undefined);
  return (
    <form action={action} className="card form">
      <Msg state={state} />
      <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
      <button className="btn block" disabled={pending}>{pending ? "Odosielam…" : "Poslať odkaz na obnovu"}</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="card form">
      <Msg state={state} />
      <input type="hidden" name="token" value={token} />
      <label>Nové heslo <span className="hint">aspoň 10 znakov</span><input type="password" name="password" required minLength={10} autoComplete="new-password" /></label>
      <button className="btn block" disabled={pending}>{pending ? "Ukladám…" : "Nastaviť nové heslo"}</button>
    </form>
  );
}

export function ClaimAdminForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(claimAdmin, undefined);
  return (
    <form action={action} className="card form">
      <Msg state={state} />
      <label>Inštalačný kód<input type="text" name="token" defaultValue={token} required /></label>
      <button className="btn" disabled={pending}>Stať sa administrátorom</button>
    </form>
  );
}

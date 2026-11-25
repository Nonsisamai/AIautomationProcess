"use client";
import { useActionState } from "react";
import { changePassword, deleteAccount, updateName } from "@/app/actions/account";

function Msg({ state }: { state: { error?: string; ok?: string } | undefined }) {
  if (state?.error) return <div className="alert error" role="alert">{state.error}</div>;
  if (state?.ok) return <div className="alert ok" role="status">{state.ok}</div>;
  return null;
}

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateName, undefined);
  return (
    <form action={action} className="card form">
      <h2 className="mt0">Osobné údaje</h2>
      <Msg state={state} />
      <label>Meno a priezvisko<input type="text" name="name" defaultValue={name} required /></label>
      <div><button className="btn" disabled={pending}>Uložiť</button></div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="card form">
      <h2 className="mt0">Zmena hesla</h2>
      <Msg state={state} />
      <label>Súčasné heslo<input type="password" name="current" required autoComplete="current-password" /></label>
      <label>Nové heslo <span className="hint">aspoň 10 znakov</span><input type="password" name="next" required minLength={10} autoComplete="new-password" /></label>
      <div><button className="btn" disabled={pending}>Zmeniť heslo</button></div>
    </form>
  );
}

export function DeleteForm() {
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="card form" style={{ borderColor: "var(--red)" }}>
      <h2 className="mt0">Vymazanie účtu</h2>
      <p className="mt0 muted">Natrvalo vymažeme účet, všetky zmluvy, analýzy, správy a posúdenia. Vydané potvrdenia advokátov prestanú byť overiteľné. Krok sa nedá vrátiť.</p>
      <Msg state={state} />
      <label>Pre potvrdenie napíšte VYMAZAŤ<input type="text" name="confirm" required autoComplete="off" /></label>
      <label>Heslo<input type="password" name="password" required autoComplete="current-password" /></label>
      <div><button className="btn danger" disabled={pending}>Natrvalo vymazať účet</button></div>
    </form>
  );
}

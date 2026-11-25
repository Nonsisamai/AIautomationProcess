"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="stack card">
      {state?.error && <div className="alert error">{state.error}</div>}
      <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
      <label>Heslo<input type="password" name="password" required autoComplete="current-password" /></label>
      <button className="btn" disabled={pending}>{pending ? "Prihlasujem…" : "Prihlásiť sa"}</button>
    </form>
  );
}

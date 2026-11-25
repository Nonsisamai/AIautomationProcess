"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { JURISDICTIONS } from "@/lib/config";

export type FormState = { error?: string; ok?: string } | undefined;

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = form.get("role") === "lawyer" ? "lawyer" : "client";
  if (!form.get("terms")) return { error: "Musíte súhlasiť s obchodnými podmienkami a zásadami ochrany údajov." };
  if (name.length < 2) return { error: "Zadajte meno." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Zadajte platný e-mail." };
  if (password.length < 10) return { error: "Heslo musí mať aspoň 10 znakov." };

  let sak = "", firm = "", bar = "SAK";
  let jurisdictions: string[] = [];
  if (role === "lawyer") {
    sak = String(form.get("sak_number") ?? "").trim();
    firm = String(form.get("firm") ?? "").trim();
    bar = String(form.get("bar") ?? "SAK").trim() || "SAK";
    jurisdictions = form.getAll("jurisdictions").map(String).filter((j) => j in JURISDICTIONS);
    if (!sak) return { error: "Zadajte evidenčné číslo advokáta." };
    if (!jurisdictions.length) return { error: "Vyberte aspoň jednu krajinu, ktorej právo posudzujete." };
    if (!form.get("lawyer_terms")) return { error: "Potvrďte podmienky pre advokátov." };
  }

  const existing = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (existing.length) return { error: "Účet s týmto e-mailom už existuje." };

  const hash = await bcrypt.hash(password, 12);
  const [user] = await sql<{ id: string }[]>`
    INSERT INTO users (email, password_hash, name, role) VALUES (${email}, ${hash}, ${name}, ${role}) RETURNING id`;
  if (role === "lawyer") {
    await sql`INSERT INTO lawyer_profiles (user_id, sak_number, bar, firm, jurisdictions)
              VALUES (${user.id}, ${sak}, ${bar}, ${firm || null}, ${jurisdictions})`;
  }
  await createSession(user.id);
  redirect(role === "lawyer" ? "/advokat" : "/kontrola/nova");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const rows = await sql<{ id: string; password_hash: string; role: string }[]>`
    SELECT id, password_hash, role FROM users WHERE email = ${email}`;
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { error: "Nesprávny e-mail alebo heslo." };
  }
  await createSession(user.id);
  redirect(user.role === "lawyer" ? "/advokat" : user.role === "admin" ? "/admin" : "/moje");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

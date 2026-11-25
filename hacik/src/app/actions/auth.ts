"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { sql, audit } from "@/lib/db";
import { createSession, destroySession, getUser, homeFor, type Role } from "@/lib/auth";
import { allow } from "@/lib/ratelimit";
import { clientIp, str } from "@/lib/util";
import { BARS, JURISDICTIONS, TERMS_VERSION, config, features } from "@/lib/config";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { createResetLink } from "@/lib/resets";
import { sendEmail } from "@/lib/email";
import { notify } from "@/lib/notify";

export type FormState = { error?: string; ok?: string } | undefined;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

let dummy: string | null = null;
async function dummyHash() {
  dummy ??= await bcrypt.hash(randomToken(16), 12);
  return dummy;
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await allow(`register:${ip}`, 10, 3600))) return { error: "Príliš veľa registrácií z tejto siete. Skúste to neskôr." };

  const name = str(form, "name", 120);
  const email = str(form, "email", 200).toLowerCase();
  const password = String(form.get("password") ?? "");
  const role: Role = form.get("role") === "lawyer" ? "lawyer" : "client";
  if (!form.get("terms")) return { error: "Na pokračovanie potrebujeme váš súhlas s podmienkami." };
  if (name.length < 2) return { error: "Zadajte meno a priezvisko." };
  if (!EMAIL_RE.test(email)) return { error: "Zadajte platný e-mail." };
  if (password.length < 10) return { error: "Heslo musí mať aspoň 10 znakov." };

  let lawyer: { bar: string; barNumber: string; firm: string; city: string; phone: string; jurisdictions: string[] } | null = null;
  if (role === "lawyer") {
    lawyer = {
      bar: str(form, "bar", 10) in BARS ? str(form, "bar", 10) : "SAK",
      barNumber: str(form, "bar_number", 40),
      firm: str(form, "firm", 160),
      city: str(form, "city", 80),
      phone: str(form, "phone", 40),
      jurisdictions: form.getAll("jurisdictions").map(String).filter((j) => j in JURISDICTIONS && j !== "OTHER"),
    };
    if (!lawyer.barNumber) return { error: "Zadajte evidenčné číslo advokáta." };
    if (!lawyer.phone) return { error: "Zadajte telefón – overujeme ním vašu totožnosť." };
    if (!lawyer.jurisdictions.length) return { error: "Vyberte aspoň jednu krajinu, ktorej právo posudzujete." };
    if (!form.get("lawyer_terms")) return { error: "Potvrďte podmienky pre advokátov." };
  }

  const existing = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (existing.length) return { error: "Účet s týmto e-mailom už existuje. Prihláste sa alebo si obnovte heslo." };

  const hash = await bcrypt.hash(password, 12);
  const [user] = await sql<{ id: string; session_version: number }[]>`
    INSERT INTO users (email, password_hash, name, role, terms_version)
    VALUES (${email}, ${hash}, ${name}, ${role}, ${TERMS_VERSION}) RETURNING id, session_version`;
  if (lawyer) {
    await sql`INSERT INTO lawyer_profiles (user_id, bar, bar_number, firm, city, phone, jurisdictions)
              VALUES (${user.id}, ${lawyer.bar}, ${lawyer.barNumber}, ${lawyer.firm || null}, ${lawyer.city || null}, ${lawyer.phone}, ${lawyer.jurisdictions})`;
    const admins = await sql<{ id: string }[]>`SELECT id FROM users WHERE role = 'admin'`;
    for (const a of admins) await notify(a.id, `Nový advokát čaká na overenie: ${name}`, "/admin");
  }
  await audit(user.id, "user.registered", user.id, { role });
  await createSession(user.id, user.session_version);
  redirect(role === "lawyer" ? "/advokat" : "/kontrola/nova");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email", 200).toLowerCase();
  const password = String(form.get("password") ?? "");
  const ip = await clientIp();
  if (!(await allow(`login:${ip}`, 30, 900)) || !(await allow(`login:${email}`, 8, 900))) {
    return { error: "Príliš veľa neúspešných pokusov. Skúste to o 15 minút alebo si obnovte heslo." };
  }
  const [user] = await sql<{ id: string; password_hash: string; role: Role; session_version: number }[]>`
    SELECT id, password_hash, role, session_version FROM users WHERE email = ${email}`;
  // Pri neexistujúcom účte porovnávame s náhodným hashom, aby odpoveď trvala rovnako dlho.
  const ok = await bcrypt.compare(password, user?.password_hash ?? (await dummyHash()));
  if (!user || !ok) return { error: "Nesprávny e-mail alebo heslo." };
  await sql`UPDATE users SET last_login_at = now() WHERE id = ${user.id}`;
  await createSession(user.id, user.session_version);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : homeFor(user.role));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email", 200).toLowerCase();
  const ip = await clientIp();
  if (!(await allow(`forgot:${ip}`, 5, 3600))) return { error: "Príliš veľa žiadostí. Skúste to neskôr." };
  if (!features.email()) {
    return { error: `Automatické e-maily ešte nie sú zapnuté. Napíšte nám na ${config.operator.email} a pošleme vám odkaz na obnovu hesla.` };
  }
  const [user] = await sql<{ id: string }[]>`SELECT id FROM users WHERE email = ${email}`;
  if (user) {
    const link = await createResetLink(user.id);
    await sendEmail(email, "Obnova hesla – Háčik", `Na obnovu hesla kliknite na odkaz (platí 1 hodinu):\n${link}\n\nAk ste o obnovu nežiadali, e-mail ignorujte.`);
  }
  return { ok: "Ak účet s týmto e-mailom existuje, poslali sme naň odkaz na obnovu hesla." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { error: "Heslo musí mať aspoň 10 znakov." };
  const [row] = await sql<{ user_id: string }[]>`
    UPDATE password_resets SET used_at = now()
    WHERE token_hash = ${sha256Hex(token)} AND used_at IS NULL AND expires_at > now()
    RETURNING user_id`;
  if (!row) return { error: "Odkaz je neplatný alebo vypršal. Požiadajte o nový." };
  const hash = await bcrypt.hash(password, 12);
  const [u] = await sql<{ session_version: number; role: Role }[]>`
    UPDATE users SET password_hash = ${hash}, session_version = session_version + 1 WHERE id = ${row.user_id}
    RETURNING session_version, role`;
  await audit(row.user_id, "user.password_reset", row.user_id);
  await createSession(row.user_id, u.session_version);
  redirect(homeFor(u.role));
}

export async function claimAdmin(_: FormState, form: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Najprv sa prihláste." };
  const token = String(form.get("token") ?? "");
  const expected = process.env.ADMIN_SETUP_TOKEN;
  if (!expected || token.length < 20 || sha256Hex(token) !== sha256Hex(expected)) return { error: "Neplatný kód." };
  const [{ admins }] = await sql<{ admins: number }[]>`SELECT count(*)::int AS admins FROM users WHERE role = 'admin'`;
  if (admins > 0) return { error: "Administrátor už existuje. Ďalších pridáte cez skript db:make-admin." };
  await sql`UPDATE users SET role = 'admin' WHERE id = ${user.id}`;
  await sql`DELETE FROM lawyer_profiles WHERE user_id = ${user.id}`;
  await audit(user.id, "admin.claimed", user.id);
  redirect("/admin");
}

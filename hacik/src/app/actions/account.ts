"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql, audit } from "@/lib/db";
import { createSession, destroySession, requireUser } from "@/lib/auth";
import { str } from "@/lib/util";
import type { FormState } from "./auth";

export async function updateName(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = str(form, "name", 120);
  if (name.length < 2) return { error: "Zadajte meno." };
  await sql`UPDATE users SET name = ${name} WHERE id = ${user.id}`;
  revalidatePath("/", "layout");
  return { ok: "Meno bolo uložené." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 10) return { error: "Nové heslo musí mať aspoň 10 znakov." };
  const [u] = await sql<{ password_hash: string }[]>`SELECT password_hash FROM users WHERE id = ${user.id}`;
  if (!u || !(await bcrypt.compare(current, u.password_hash))) return { error: "Súčasné heslo nie je správne." };
  const hash = await bcrypt.hash(next, 12);
  const [r] = await sql<{ session_version: number }[]>`
    UPDATE users SET password_hash = ${hash}, session_version = session_version + 1 WHERE id = ${user.id} RETURNING session_version`;
  await createSession(user.id, r.session_version);
  await audit(user.id, "user.password_changed", user.id);
  return { ok: "Heslo bolo zmenené. Ostatné zariadenia boli odhlásené." };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (str(form, "confirm", 20) !== "VYMAZAŤ") return { error: "Pre potvrdenie napíšte VYMAZAŤ veľkými písmenami." };
  const [u] = await sql<{ password_hash: string }[]>`SELECT password_hash FROM users WHERE id = ${user.id}`;
  if (!u || !(await bcrypt.compare(String(form.get("password") ?? ""), u.password_hash))) return { error: "Heslo nie je správne." };
  if (user.role === "lawyer") {
    const [busy] = await sql`SELECT 1 FROM review_requests WHERE lawyer_id = ${user.id} LIMIT 1`;
    const [certs] = await sql`SELECT 1 FROM certificates WHERE lawyer_id = ${user.id} LIMIT 1`;
    if (busy || certs) {
      return { error: "Máte zákazky alebo vydané potvrdenia, ktoré musia zostať overiteľné. Napíšte nám a účet uzavrieme ručne." };
    }
  }
  if (user.role === "client") {
    const [busy] = await sql`SELECT 1 FROM review_requests WHERE client_id = ${user.id} AND status = 'in_progress' LIMIT 1`;
    if (busy) return { error: "Advokát práve pracuje na vašej zmluve. Účet môžete vymazať po dokončení posúdenia." };
  }
  await sql`DELETE FROM users WHERE id = ${user.id}`;
  await audit(null, "user.deleted", user.id);
  await destroySession();
  redirect("/?ucet=vymazany");
}

export async function markAllRead() {
  const user = await requireUser();
  await sql`UPDATE notifications SET read_at = now() WHERE user_id = ${user.id} AND read_at IS NULL`;
  revalidatePath("/", "layout");
}

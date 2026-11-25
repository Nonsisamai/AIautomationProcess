"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql, audit } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { createResetLink } from "@/lib/resets";
import { refundFee } from "@/lib/payments";
import { isUuid, str } from "@/lib/util";

export async function setLawyerStatus(form: FormData) {
  const admin = await requireUser(["admin"]);
  const id = str(form, "user_id", 40);
  const status = str(form, "status", 20);
  const note = str(form, "note", 300);
  if (!isUuid(id) || !["approved", "rejected", "suspended", "pending"].includes(status)) return;
  await sql`UPDATE lawyer_profiles SET status = ${status}, status_note = ${note || null},
            approved_at = CASE WHEN ${status} = 'approved' THEN now() ELSE approved_at END
            WHERE user_id = ${id}`;
  await audit(admin.id, `lawyer.${status}`, id, { note });
  if (status === "approved") await notify(id, "Váš účet advokáta bol overený – môžete posielať ponuky", "/advokat");
  if (status === "rejected" || status === "suspended") await notify(id, "Stav vášho účtu advokáta sa zmenil", "/advokat", note || undefined);
  revalidatePath("/admin");
}

export async function adminResetLink(form: FormData) {
  const admin = await requireUser(["admin"]);
  const email = str(form, "email", 200).toLowerCase();
  const [u] = await sql<{ id: string }[]>`SELECT id FROM users WHERE email = ${email}`;
  if (!u) redirect(`/admin/pouzivatelia?q=${encodeURIComponent(email)}&chyba=nenajdeny`);
  const link = await createResetLink(u.id);
  await audit(admin.id, "admin.reset_link", u.id);
  redirect(`/admin/pouzivatelia?q=${encodeURIComponent(email)}&odkaz=${encodeURIComponent(link)}`);
}

export async function adminRefund(form: FormData) {
  const admin = await requireUser(["admin"]);
  const id = str(form, "request_id", 40);
  if (!isUuid(id)) return;
  const msg = await refundFee(id, admin.id);
  redirect(`/admin?sprava=${encodeURIComponent(msg)}`);
}

export async function adminRevokeCertificate(form: FormData) {
  const admin = await requireUser(["admin"]);
  const code = str(form, "code", 40);
  const reason = str(form, "reason", 300) || "zrušené prevádzkovateľom";
  await sql`UPDATE certificates SET revoked_at = now(), revoke_reason = ${reason} WHERE code = ${code} AND revoked_at IS NULL`;
  await audit(admin.id, "certificate.revoked_by_admin", code, { reason });
  revalidatePath("/admin");
}

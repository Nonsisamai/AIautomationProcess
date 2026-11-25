"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireApprovedLawyer } from "@/lib/auth";
import { VERDICTS } from "@/lib/config";
import { certificateCode, isUuid } from "@/lib/util";

export async function submitQuote(form: FormData) {
  const user = await requireApprovedLawyer();
  const requestId = String(form.get("request_id"));
  const price = Math.round(Number(String(form.get("price")).replace(",", ".")) * 100);
  const days = Math.round(Number(form.get("days")));
  const message = String(form.get("message") ?? "").trim().slice(0, 3000);
  if (!isUuid(requestId) || !(price > 0) || !(days > 0) || message.length < 10) {
    redirect(`/advokat/poziadavka/${requestId}?chyba=1`);
  }
  const [rr] = await sql`
    SELECT rr.id FROM review_requests rr JOIN checks c ON c.id = rr.check_id JOIN lawyer_profiles lp ON lp.user_id = ${user.id}
    WHERE rr.id = ${requestId} AND rr.status = 'open' AND (c.jurisdiction = ANY(lp.jurisdictions) OR c.jurisdiction = 'OTHER')`;
  if (!rr) redirect("/advokat");
  await sql`
    INSERT INTO quotes (request_id, lawyer_id, price_cents, delivery_days, message)
    VALUES (${requestId}, ${user.id}, ${price}, ${days}, ${message})
    ON CONFLICT (request_id, lawyer_id) DO UPDATE SET price_cents = EXCLUDED.price_cents,
      delivery_days = EXCLUDED.delivery_days, message = EXCLUDED.message, created_at = now()`;
  revalidatePath(`/advokat/poziadavka/${requestId}`);
}

export async function submitOpinion(form: FormData) {
  const user = await requireApprovedLawyer();
  const requestId = String(form.get("request_id"));
  const verdict = String(form.get("verdict"));
  const body = String(form.get("body") ?? "").trim().slice(0, 20000);
  if (!isUuid(requestId) || !(verdict in VERDICTS) || body.length < 30) {
    redirect(`/advokat/poziadavka/${requestId}?chyba=2`);
  }
  const [rr] = await sql<{ id: string; title: string; doc_sha256: string }[]>`
    SELECT rr.id, c.title, c.doc_sha256 FROM review_requests rr JOIN checks c ON c.id = rr.check_id
    WHERE rr.id = ${requestId} AND rr.lawyer_id = ${user.id} AND rr.status = 'in_progress'`;
  if (!rr) redirect("/advokat");

  await sql.begin(async (tx) => {
    await tx`INSERT INTO opinions (request_id, lawyer_id, verdict, body) VALUES (${requestId}, ${user.id}, ${verdict}, ${body})`;
    if (form.get("certify") && verdict !== "not_recommended") {
      await tx`INSERT INTO certificates (code, request_id, lawyer_id, verdict, contract_title, doc_sha256)
               VALUES (${certificateCode()}, ${requestId}, ${user.id}, ${verdict}, ${rr.title}, ${rr.doc_sha256})`;
    }
    await tx`UPDATE review_requests SET status = 'delivered' WHERE id = ${requestId}`;
  });
  revalidatePath(`/advokat/poziadavka/${requestId}`);
}

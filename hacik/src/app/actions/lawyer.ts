"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql, audit } from "@/lib/db";
import { requireApprovedLawyer, requireUser } from "@/lib/auth";
import { JURISDICTIONS, VERDICTS } from "@/lib/config";
import { certificateCode, encryptText } from "@/lib/crypto";
import { notify } from "@/lib/notify";
import { isUuid, str } from "@/lib/util";

export async function submitQuote(form: FormData) {
  const user = await requireApprovedLawyer();
  const requestId = str(form, "request_id", 40);
  const price = Math.round(Number(str(form, "price", 20).replace(",", ".")) * 100);
  const days = Math.round(Number(str(form, "days", 5)));
  const message = str(form, "message", 3000);
  if (!isUuid(requestId)) redirect("/advokat");
  if (!(price >= 100 && price <= 1_000_000) || !(days >= 1 && days <= 60) || message.length < 20) {
    redirect(`/advokat/poziadavka/${requestId}?chyba=ponuka`);
  }
  const [rr] = await sql<{ client_id: string; check_id: string }[]>`
    SELECT rr.client_id, rr.check_id FROM review_requests rr JOIN checks c ON c.id = rr.check_id
    JOIN lawyer_profiles lp ON lp.user_id = ${user.id}
    WHERE rr.id = ${requestId} AND rr.status = 'open' AND (c.jurisdiction = ANY(lp.jurisdictions) OR c.jurisdiction = 'OTHER')`;
  if (!rr) redirect("/advokat");
  const [res] = await sql<{ inserted: boolean }[]>`
    INSERT INTO quotes (request_id, lawyer_id, price_cents, delivery_days, message)
    VALUES (${requestId}, ${user.id}, ${price}, ${days}, ${message})
    ON CONFLICT (request_id, lawyer_id) DO UPDATE SET price_cents = EXCLUDED.price_cents,
      delivery_days = EXCLUDED.delivery_days, message = EXCLUDED.message, created_at = now()
    RETURNING (xmax = 0) AS inserted`;
  await audit(user.id, "quote.submitted", requestId, { price });
  if (res.inserted) await notify(rr.client_id, "Máte novú cenovú ponuku od advokáta", `/kontrola/${rr.check_id}`);
  revalidatePath(`/advokat/poziadavka/${requestId}`);
}

export async function withdrawQuote(form: FormData) {
  const user = await requireApprovedLawyer();
  const requestId = str(form, "request_id", 40);
  if (!isUuid(requestId)) return;
  await sql`DELETE FROM quotes q USING review_requests rr
            WHERE q.request_id = rr.id AND rr.id = ${requestId} AND q.lawyer_id = ${user.id} AND rr.status = 'open'`;
  revalidatePath(`/advokat/poziadavka/${requestId}`);
}

/** Advokát odmietne pridelenú zákazku (napr. konflikt záujmov). Klient si vyberie iného advokáta bez ďalšieho poplatku. */
export async function declineAssignment(form: FormData) {
  const user = await requireApprovedLawyer();
  const requestId = str(form, "request_id", 40);
  const reason = str(form, "reason", 500);
  if (!isUuid(requestId)) return;
  const [rr] = await sql<{ client_id: string; check_id: string }[]>`
    UPDATE review_requests SET status = 'open', lawyer_id = NULL, accepted_quote_id = NULL, assigned_at = NULL, updated_at = now()
    WHERE id = ${requestId} AND lawyer_id = ${user.id} AND status = 'in_progress'
      AND NOT EXISTS (SELECT 1 FROM opinions o WHERE o.request_id = ${requestId})
    RETURNING client_id, check_id`;
  if (!rr) redirect("/advokat");
  await sql`DELETE FROM quotes WHERE request_id = ${requestId} AND lawyer_id = ${user.id}`;
  await audit(user.id, "request.declined_by_lawyer", requestId, { reason });
  await notify(
    rr.client_id,
    "Advokát zákazku odmietol – vyberte si prosím iného",
    `/kontrola/${rr.check_id}`,
    reason ? `Dôvod: ${reason}. Poplatok platformy znova neplatíte.` : "Poplatok platformy znova neplatíte.",
  );
  redirect("/advokat?odmietnute=1");
}

export async function submitOpinion(form: FormData) {
  const user = await requireApprovedLawyer();
  const requestId = str(form, "request_id", 40);
  const verdict = str(form, "verdict", 40);
  const body = str(form, "body", 20000);
  if (!isUuid(requestId)) redirect("/advokat");
  if (!(verdict in VERDICTS) || body.length < 50) redirect(`/advokat/poziadavka/${requestId}?chyba=stanovisko`);
  const [rr] = await sql<{ title: string; doc_sha256: string; client_id: string; check_id: string }[]>`
    SELECT c.title, c.doc_sha256, rr.client_id, rr.check_id FROM review_requests rr JOIN checks c ON c.id = rr.check_id
    WHERE rr.id = ${requestId} AND rr.lawyer_id = ${user.id} AND rr.status = 'in_progress'`;
  if (!rr) redirect("/advokat");
  const certify = Boolean(form.get("certify")) && verdict !== "not_recommended";
  await sql.begin(async (tx) => {
    await tx`INSERT INTO opinions (request_id, lawyer_id, verdict, body_enc) VALUES (${requestId}, ${user.id}, ${verdict}, ${encryptText(body)})`;
    if (certify) {
      await tx`INSERT INTO certificates (code, request_id, lawyer_id, verdict, contract_title, doc_sha256)
               VALUES (${certificateCode()}, ${requestId}, ${user.id}, ${verdict}, ${rr.title}, ${rr.doc_sha256})`;
    }
    await tx`UPDATE review_requests SET status = 'delivered', delivered_at = now(), updated_at = now() WHERE id = ${requestId}`;
  });
  await audit(user.id, "opinion.delivered", requestId, { verdict, certify });
  await notify(rr.client_id, "Advokát dokončil posúdenie vašej zmluvy", `/kontrola/${rr.check_id}`);
  revalidatePath(`/advokat/poziadavka/${requestId}`);
}

export async function revokeCertificate(form: FormData) {
  const user = await requireApprovedLawyer();
  const code = str(form, "code", 40);
  const reason = str(form, "reason", 300) || "zrušené advokátom";
  await sql`UPDATE certificates SET revoked_at = now(), revoke_reason = ${reason}
            WHERE code = ${code} AND lawyer_id = ${user.id} AND revoked_at IS NULL`;
  await audit(user.id, "certificate.revoked", code, { reason });
  revalidatePath("/advokat");
}

export async function updateLawyerProfile(form: FormData) {
  const user = await requireUser(["lawyer"]);
  const jurisdictions = form.getAll("jurisdictions").map(String).filter((j) => j in JURISDICTIONS && j !== "OTHER");
  const termsUrl = str(form, "terms_url", 300);
  await sql`
    UPDATE lawyer_profiles SET
      firm = ${str(form, "firm", 160) || null}, city = ${str(form, "city", 80) || null}, phone = ${str(form, "phone", 40) || null},
      specializations = ${str(form, "specializations", 300) || null}, bio = ${str(form, "bio", 1500) || null},
      billing_info = ${str(form, "billing_info", 1000) || null},
      terms_url = ${/^https:\/\//.test(termsUrl) ? termsUrl : null},
      jurisdictions = ${jurisdictions.length ? jurisdictions : ["SK"]}
    WHERE user_id = ${user.id}`;
  revalidatePath("/advokat/profil");
  redirect("/advokat/profil?ulozene=1");
}

"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sql, audit } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { config, euro, features } from "@/lib/config";
import { getStripe } from "@/lib/stripe";
import { markPaid } from "@/lib/payments";
import { notify, notifyLawyers } from "@/lib/notify";
import { encryptText } from "@/lib/crypto";
import { processCheck } from "@/lib/jobs";
import { isUuid, str } from "@/lib/util";

export async function requestReview(form: FormData) {
  const user = await requireUser(["client"]);
  const checkId = str(form, "check_id", 40);
  const note = str(form, "note", 2000);
  const deadline = str(form, "deadline", 10);
  if (!isUuid(checkId)) return;
  const [check] = await sql<{ jurisdiction: string; contract_type: string | null }[]>`
    SELECT jurisdiction, contract_type FROM checks WHERE id = ${checkId} AND user_id = ${user.id} AND status = 'done'`;
  if (!check) return;
  const rows = await sql<{ id: string }[]>`
    INSERT INTO review_requests (check_id, client_id, note, deadline, platform_fee_cents)
    VALUES (${checkId}, ${user.id}, ${note || null}, ${/^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : null}, ${config.platformReviewFeeCents})
    ON CONFLICT (check_id) DO UPDATE SET status = 'open', note = EXCLUDED.note, deadline = EXCLUDED.deadline, updated_at = now()
    WHERE review_requests.status = 'cancelled'
    RETURNING id`;
  if (rows[0]) {
    await audit(user.id, "request.created", rows[0].id);
    after(() =>
      notifyLawyers(check.jurisdiction, `Nová požiadavka na kontrolu zmluvy: ${check.contract_type ?? "zmluva"}`, `/advokat/poziadavka/${rows[0].id}`),
    );
  }
  revalidatePath(`/kontrola/${checkId}`);
}

export async function cancelRequest(form: FormData) {
  const user = await requireUser(["client"]);
  const requestId = str(form, "request_id", 40);
  if (!isUuid(requestId)) return;
  const [row] = await sql<{ check_id: string }[]>`
    UPDATE review_requests SET status = 'cancelled', accepted_quote_id = NULL, lawyer_id = NULL, updated_at = now()
    WHERE id = ${requestId} AND client_id = ${user.id} AND status IN ('open','awaiting_payment')
    RETURNING check_id`;
  if (row) {
    await audit(user.id, "request.cancelled", requestId);
    revalidatePath(`/kontrola/${row.check_id}`);
  }
}

export async function acceptQuote(form: FormData) {
  const user = await requireUser(["client"]);
  const quoteId = str(form, "quote_id", 40);
  const checkId = str(form, "check_id", 40);
  if (!isUuid(quoteId) || !isUuid(checkId)) return;
  if (!form.get("share_consent")) redirect(`/kontrola/${checkId}?chyba=suhlas`);

  const [q] = await sql<{ request_id: string; lawyer_id: string; check_id: string; platform_fee_cents: number; title: string; paid_at: Date | null; price_cents: number }[]>`
    SELECT q.request_id, q.lawyer_id, rr.check_id, rr.platform_fee_cents, c.title, rr.paid_at, q.price_cents
    FROM quotes q JOIN review_requests rr ON rr.id = q.request_id JOIN checks c ON c.id = rr.check_id
    WHERE q.id = ${quoteId} AND rr.client_id = ${user.id} AND rr.status IN ('open','awaiting_payment')`;
  if (!q) redirect(`/kontrola/${checkId}`);

  await sql`UPDATE review_requests SET accepted_quote_id = ${quoteId}, lawyer_id = ${q.lawyer_id}, status = 'awaiting_payment', updated_at = now()
            WHERE id = ${q.request_id}`;
  await audit(user.id, "quote.accepted", quoteId, { price_cents: q.price_cents });

  const stripe = getStripe();
  // Poplatok už bol zaplatený (napr. predchádzajúci advokát zákazku odmietol) alebo platby nie sú zapnuté (pilotný režim).
  if (q.paid_at || !stripe) {
    await markPaid(q.request_id, null, null, Boolean(q.paid_at));
    redirect(`/kontrola/${q.check_id}`);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "sk",
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: q.platform_fee_cents,
          product_data: {
            name: "Háčik – poplatok za sprostredkovanie kontroly zmluvy advokátom",
            description: `Technická služba platformy. Odmenu advokáta (${euro(q.price_cents)}) hradíte priamo advokátovi.`,
          },
        },
      },
    ],
    metadata: { request_id: q.request_id },
    payment_intent_data: { metadata: { request_id: q.request_id } },
    success_url: `${config.appUrl}/kontrola/${q.check_id}?platba=ok`,
    cancel_url: `${config.appUrl}/kontrola/${q.check_id}?platba=zrusena`,
  });
  await sql`UPDATE review_requests SET stripe_session_id = ${session.id} WHERE id = ${q.request_id}`;
  redirect(session.url!);
}

export async function retryCheck(form: FormData) {
  const user = await requireUser(["client"]);
  const checkId = str(form, "check_id", 40);
  if (!isUuid(checkId) || !features.ai()) return;
  const rows = await sql`
    UPDATE checks SET status = 'queued', attempts = 0, next_attempt_at = NULL, error = NULL
    WHERE id = ${checkId} AND user_id = ${user.id} AND status = 'failed'
      AND EXISTS (SELECT 1 FROM documents d WHERE d.check_id = checks.id)
    RETURNING id`;
  if (rows.length) after(() => processCheck(checkId));
  revalidatePath(`/kontrola/${checkId}`);
}

export async function sendMessage(form: FormData) {
  const user = await requireUser(["client", "lawyer"]);
  const requestId = str(form, "request_id", 40);
  const body = str(form, "body", 5000);
  if (!isUuid(requestId) || body.length < 1) return;
  const [rr] = await sql<{ client_id: string; lawyer_id: string; check_id: string }[]>`
    SELECT client_id, lawyer_id, check_id FROM review_requests
    WHERE id = ${requestId} AND status IN ('in_progress','delivered') AND (client_id = ${user.id} OR lawyer_id = ${user.id})`;
  if (!rr) return;
  await sql`INSERT INTO messages (request_id, sender_id, body_enc) VALUES (${requestId}, ${user.id}, ${encryptText(body)})`;
  const toLawyer = user.id === rr.client_id;
  await notify(
    toLawyer ? rr.lawyer_id : rr.client_id,
    toLawyer ? "Nová správa od klienta" : "Nová správa od advokáta",
    toLawyer ? `/advokat/poziadavka/${requestId}` : `/kontrola/${rr.check_id}`,
  );
  revalidatePath(toLawyer ? `/kontrola/${rr.check_id}` : `/advokat/poziadavka/${requestId}`);
}

export async function deleteCheck(form: FormData) {
  const user = await requireUser(["client"]);
  const checkId = str(form, "check_id", 40);
  if (!isUuid(checkId)) return;
  const [active] = await sql`SELECT 1 FROM review_requests WHERE check_id = ${checkId} AND status = 'in_progress'`;
  if (active) redirect(`/kontrola/${checkId}?chyba=prebieha`);
  await sql`DELETE FROM checks WHERE id = ${checkId} AND user_id = ${user.id}`;
  await audit(user.id, "check.deleted", checkId);
  redirect("/prehlad?vymazane=1");
}

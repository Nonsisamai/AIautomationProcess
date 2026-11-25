"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { getStripe } from "@/lib/stripe";
import { isUuid } from "@/lib/util";

export async function requestReview(form: FormData) {
  const user = await requireUser(["client"]);
  const checkId = String(form.get("check_id"));
  const note = String(form.get("note") ?? "").trim().slice(0, 2000);
  if (!isUuid(checkId)) return;
  const [check] = await sql`SELECT id FROM checks WHERE id = ${checkId} AND user_id = ${user.id}`;
  if (!check) return;
  await sql`
    INSERT INTO review_requests (check_id, client_id, note, platform_fee_cents)
    VALUES (${checkId}, ${user.id}, ${note || null}, ${config.platformReviewFeeCents})
    ON CONFLICT (check_id) DO UPDATE SET status = 'open', note = EXCLUDED.note
    WHERE review_requests.status = 'cancelled'`;
  revalidatePath(`/kontrola/${checkId}`);
}

export async function cancelRequest(form: FormData) {
  const user = await requireUser(["client"]);
  const requestId = String(form.get("request_id"));
  if (!isUuid(requestId)) return;
  const [row] = await sql<{ check_id: string }[]>`
    UPDATE review_requests SET status = 'cancelled', accepted_quote_id = NULL, lawyer_id = NULL
    WHERE id = ${requestId} AND client_id = ${user.id} AND status IN ('open','awaiting_payment')
    RETURNING check_id`;
  if (row) revalidatePath(`/kontrola/${row.check_id}`);
}

export async function acceptQuote(form: FormData) {
  const user = await requireUser(["client"]);
  const quoteId = String(form.get("quote_id"));
  if (!isUuid(quoteId)) return;
  if (!form.get("share_consent")) redirect(`/kontrola/${String(form.get("check_id"))}?chyba=suhlas`);

  const [q] = await sql<{ request_id: string; lawyer_id: string; check_id: string; platform_fee_cents: number; title: string }[]>`
    SELECT q.request_id, q.lawyer_id, rr.check_id, rr.platform_fee_cents, c.title
    FROM quotes q JOIN review_requests rr ON rr.id = q.request_id JOIN checks c ON c.id = rr.check_id
    WHERE q.id = ${quoteId} AND rr.client_id = ${user.id} AND rr.status IN ('open','awaiting_payment')`;
  if (!q) return;

  await sql`UPDATE review_requests SET accepted_quote_id = ${quoteId}, lawyer_id = ${q.lawyer_id}, status = 'awaiting_payment'
            WHERE id = ${q.request_id}`;

  const stripe = getStripe();
  if (!stripe) {
    // DEMO režim: bez platobnej brány považujeme poplatok za uhradený.
    await sql`UPDATE review_requests SET status = 'in_progress', paid_at = now() WHERE id = ${q.request_id}`;
    redirect(`/kontrola/${q.check_id}`);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: q.platform_fee_cents,
        product_data: { name: "Poplatok platformy – sprostredkovanie kontroly zmluvy advokátom", description: q.title.slice(0, 200) },
      },
    }],
    metadata: { request_id: q.request_id },
    success_url: `${config.appUrl}/kontrola/${q.check_id}?platba=ok`,
    cancel_url: `${config.appUrl}/kontrola/${q.check_id}?platba=zrusena`,
  });
  await sql`UPDATE review_requests SET stripe_session_id = ${session.id} WHERE id = ${q.request_id}`;
  redirect(session.url!);
}

export async function deleteCheck(form: FormData) {
  const user = await requireUser(["client"]);
  const checkId = String(form.get("check_id"));
  if (!isUuid(checkId)) return;
  // Po vydaní certifikátu dokument mažeme, ale záznam certifikátu (hash, advokát) zostáva kvôli overeniu.
  const [cert] = await sql`SELECT 1 FROM certificates c JOIN review_requests rr ON rr.id = c.request_id WHERE rr.check_id = ${checkId}`;
  if (cert) {
    await sql`UPDATE checks SET file_data = NULL, text_content = NULL, report = NULL WHERE id = ${checkId} AND user_id = ${user.id}`;
  } else {
    await sql`DELETE FROM checks WHERE id = ${checkId} AND user_id = ${user.id}`;
  }
  redirect("/moje");
}

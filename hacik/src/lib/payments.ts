import "server-only";
import { sql, audit } from "./db";
import { getStripe } from "./stripe";
import { notify } from "./notify";

/**
 * Odovzdá zákazku advokátovi po úhrade poplatku (charged=false = pilotný režim bez platieb). Idempotentné.
 */
export async function markPaid(requestId: string, sessionId: string | null, paymentIntent: string | null, charged = true) {
  const rows = await sql<{ lawyer_id: string; check_id: string }[]>`
    UPDATE review_requests
    SET status = 'in_progress', paid_at = CASE WHEN ${charged} THEN coalesce(paid_at, now()) ELSE paid_at END,
        assigned_at = now(), updated_at = now(),
        stripe_payment_intent = coalesce(${paymentIntent}, stripe_payment_intent)
    WHERE id = ${requestId} AND status = 'awaiting_payment'
      AND (${sessionId}::text IS NULL OR stripe_session_id = ${sessionId})
    RETURNING lawyer_id, check_id`;
  const r = rows[0];
  if (!r) return false;
  await audit(null, "request.paid", requestId, { sessionId });
  await notify(r.lawyer_id, "Máte novú zákazku – klient si vybral vašu ponuku", `/advokat/poziadavka/${requestId}`);
  return true;
}

/** Overenie platby priamo v Stripe po návrate zákazníka (funguje aj bez webhooku). */
export async function verifyCheckout(requestId: string) {
  const stripe = getStripe();
  if (!stripe) return;
  const [r] = await sql<{ stripe_session_id: string | null }[]>`
    SELECT stripe_session_id FROM review_requests WHERE id = ${requestId} AND status = 'awaiting_payment'`;
  if (!r?.stripe_session_id) return;
  try {
    const s = await stripe.checkout.sessions.retrieve(r.stripe_session_id);
    if (s.payment_status === "paid") {
      await markPaid(requestId, s.id, typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null);
    }
  } catch (e) {
    console.error("verifyCheckout failed", e);
  }
}

export async function refundFee(requestId: string, actorId: string): Promise<string> {
  const stripe = getStripe();
  const [r] = await sql<{ stripe_payment_intent: string | null; paid_at: Date | null; refunded_at: Date | null }[]>`
    SELECT stripe_payment_intent, paid_at, refunded_at FROM review_requests WHERE id = ${requestId}`;
  if (!r?.paid_at) return "Poplatok nebol uhradený.";
  if (r.refunded_at) return "Poplatok už bol vrátený.";
  if (stripe && r.stripe_payment_intent) {
    await stripe.refunds.create({ payment_intent: r.stripe_payment_intent });
  }
  await sql`UPDATE review_requests SET refunded_at = now(), updated_at = now() WHERE id = ${requestId}`;
  await audit(actorId, "request.refunded", requestId);
  return stripe && r.stripe_payment_intent ? "Poplatok bol vrátený cez Stripe." : "Označené ako vrátené (platba neprebehla cez Stripe).";
}

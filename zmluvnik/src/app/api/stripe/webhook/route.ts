import { getStripe } from "@/lib/stripe";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Stripe nie je nakonfigurovaný", { status: 501 });
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig ?? "", secret);
  } catch {
    return new Response("Neplatný podpis", { status: 400 });
  }
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const requestId = session.metadata?.request_id;
    if (requestId && session.payment_status === "paid") {
      await sql`UPDATE review_requests SET status = 'in_progress', paid_at = now()
                WHERE id = ${requestId} AND stripe_session_id = ${session.id} AND status = 'awaiting_payment'`;
    }
  }
  return Response.json({ received: true });
}

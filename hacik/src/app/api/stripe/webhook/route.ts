import { getStripe } from "@/lib/stripe";
import { markPaid } from "@/lib/payments";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Stripe webhook nie je nastavený", { status: 501 });
  const body = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Neplatný podpis", { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    if (s.payment_status === "paid" && s.metadata?.request_id) {
      await markPaid(s.metadata.request_id, s.id, typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null);
    }
  }
  return Response.json({ received: true });
}

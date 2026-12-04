import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function verifyStripeSignature(rawBody: string, signatureHeader: string, secret: string) {
  const parts = signatureHeader.split(",").map(part => part.trim());
  const timestamp = parts.find(part => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter(part => part.startsWith("v1=")).map(part => part.slice(3));
  if (!timestamp || !signatures.length) return false;
  const timestampNumber = Number(timestamp);
  if (!Number.isFinite(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false;
  const expected = createHmac("sha256", secret).update(timestamp + "." + rawBody, "utf8").digest("hex");
  return signatures.some(candidate => {
    try {
      const a = Buffer.from(expected, "hex");
      const b = Buffer.from(candidate, "hex");
      return a.length === b.length && timingSafeEqual(a, b);
    } catch { return false; }
  });
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });

  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature") || "";
  if (!verifyStripeSignature(rawBody, signature, secret)) return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });

  let event: any;
  try { event = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "Invalid event payload." }, { status: 400 }); }

  const session = event?.data?.object;
  const supportedPaidEvent = event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded";
  const failedEvent = event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired";
  if (!supportedPaidEvent && !failedEvent) return NextResponse.json({ received: true, ignored: true });

  const orderId = session?.metadata?.order_id;
  const sessionId = session?.id;
  if (!orderId || !sessionId) return NextResponse.json({ error: "Missing order or session reference." }, { status: 400 });

  const paid = supportedPaidEvent && (event.type === "checkout.session.async_payment_succeeded" || session.payment_status === "paid");
  if (supportedPaidEvent && !paid) return NextResponse.json({ received: true, awaitingPayment: true });

  try {
    const admin = createAdminClient();
    const { data: payment, error: paymentLookupError } = await admin.from("payments")
      .select("id,status,provider_reference,amount,currency")
      .eq("order_id", orderId)
      .eq("provider", "stripe")
      .maybeSingle();
    if (paymentLookupError || !payment || payment.provider_reference !== sessionId) return NextResponse.json({ error: "Payment session does not match this order." }, { status: 400 });
    if (payment.currency !== "EUR" || session.currency !== "eur" || Number(session.amount_total) !== Math.round(Number(payment.amount) * 100) || session.mode !== "payment" || session.metadata?.order_id !== orderId) {
      return NextResponse.json({ error: "Stripe amount, currency or order metadata mismatch." }, { status: 400 });
    }

    if (!paid && (payment.status === "succeeded")) return NextResponse.json({ received: true, duplicate: true, protectedPaidOrder: true });
    if (payment.status === "succeeded" && paid) return NextResponse.json({ received: true, duplicate: true });

    const now = new Date().toISOString();
    const { error: paymentUpdateError } = await admin.from("payments").update({ status: paid ? "succeeded" : "failed", paid_at: paid ? now : null }).eq("id", payment.id);
    if (paymentUpdateError) throw paymentUpdateError;

    const { error: orderUpdateError } = await admin.from("orders").update({ status: paid ? "paid" : "failed", paid_at: paid ? now : null }).eq("id", orderId);
    if (orderUpdateError) throw orderUpdateError;
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}

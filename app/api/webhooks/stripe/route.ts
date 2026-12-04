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

  if ((event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") && session?.metadata?.membership_subscription_id) {
    const membershipId = session.metadata.membership_subscription_id;
    try {
      const admin = createAdminClient();
      const now = new Date().toISOString();
      const { error: membershipError } = await admin.from("membership_subscriptions").update({status:"expired",updated_at:now}).eq("id",membershipId).eq("status","pending");
      if (membershipError) throw membershipError;
      const { error: attemptError } = await admin.from("membership_payment_attempts").update({status:"failed"}).eq("membership_subscription_id",membershipId).eq("status","pending");
      if (attemptError) throw attemptError;
      return NextResponse.json({received:true,membership:true});
    } catch (error) {
      console.error("Stripe membership checkout expiration failed:",error);
      return NextResponse.json({error:"Membership checkout expiration failed."},{status:500});
    }
  }

  if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && session?.metadata?.membership_subscription_id) {
    const membershipId = session.metadata.membership_subscription_id;
    const reference = session.metadata.membership_reference;
    const paid = session.mode === "subscription" || session.payment_status === "paid";
    if (!paid) return NextResponse.json({ received: true, awaitingPayment: true });
    try {
      const admin = createAdminClient();
      const { data: membership, error: membershipError } = await admin.from("membership_subscriptions")
        .select("id,user_id,checkout_reference").eq("id", membershipId).maybeSingle();
      if (membershipError || !membership || membership.checkout_reference !== reference) {
        return NextResponse.json({ error: "Membership checkout reference mismatch." }, { status: 400 });
      }
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      let providerStatus = "active";
      let periodStart = new Date();
      let periodEnd: Date | null = null;
      if (session.mode === "subscription" && subscriptionId) {
        const subscriptionResponse = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(subscriptionId), {
          headers: { Authorization: "Bearer " + secret }, cache: "no-store",
        });
        const subscriptionData = await subscriptionResponse.json();
        if (!subscriptionResponse.ok) throw new Error(subscriptionData?.error?.message || "Unable to retrieve Stripe subscription.");
        providerStatus = subscriptionData.status === "active" || subscriptionData.status === "trialing" ? "active"
          : subscriptionData.status === "past_due" || subscriptionData.status === "unpaid" ? "past_due"
          : subscriptionData.status === "canceled" ? "cancelled" : "pending";
        if (subscriptionData.current_period_start) periodStart = new Date(subscriptionData.current_period_start * 1000);
        if (subscriptionData.current_period_end) periodEnd = new Date(subscriptionData.current_period_end * 1000);
      }
      const now = new Date().toISOString();
      await admin.from("membership_subscriptions").update({status:"expired",updated_at:now}).eq("user_id", membership.user_id).eq("status","active").neq("id",membership.id);
      const { error: updateError } = await admin.from("membership_subscriptions").update({
        status: providerStatus,
        provider_subscription_id: subscriptionId || null,
        provider_customer_id: typeof session.customer === "string" ? session.customer : session.customer?.id || null,
        current_period_start: paid ? periodStart.toISOString() : null,
        current_period_end: periodEnd?.toISOString() || null,
        updated_at: now,
      }).eq("id", membership.id);
      if (updateError) throw updateError;
      await admin.from("membership_payment_attempts").update({
        status: "succeeded", provider_reference: session.id, paid_at: now,
      }).eq("membership_subscription_id", membership.id);
      return NextResponse.json({ received: true, membership: true });
    } catch (error) {
      console.error("Stripe membership webhook failed:", error);
      return NextResponse.json({ error: "Membership webhook processing failed." }, { status: 500 });
    }
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data?.object;
    const subscriptionId = subscription?.id;
    if (!subscriptionId) return NextResponse.json({ error: "Missing Stripe subscription id." }, { status: 400 });
    const providerStatus = event.type === "customer.subscription.deleted" || subscription.status === "canceled" ? "cancelled"
      : subscription.status === "active" || subscription.status === "trialing" ? "active"
      : subscription.status === "past_due" || subscription.status === "unpaid" ? "past_due" : "pending";
    try {
      const admin = createAdminClient();
      const { error } = await admin.from("membership_subscriptions").update({
        status: providerStatus,
        cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
        current_period_start: subscription.current_period_start ? new Date(subscription.current_period_start * 1000).toISOString() : null,
        current_period_end: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq("provider_subscription_id", subscriptionId);
      if (error) throw error;
      return NextResponse.json({ received: true, membership: true });
    } catch (error) {
      console.error("Stripe subscription update failed:", error);
      return NextResponse.json({ error: "Subscription update failed." }, { status: 500 });
    }
  }

  if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    const invoice = event.data?.object;
    const subscriptionId = typeof invoice?.subscription === "string" ? invoice.subscription : invoice?.subscription?.id;
    if (subscriptionId) {
      try {
        const admin = createAdminClient();
        const { error } = await admin.from("membership_subscriptions").update({
          status: event.type === "invoice.paid" ? "active" : "past_due",
          updated_at: new Date().toISOString(),
        }).eq("provider_subscription_id", subscriptionId);
        if (error) throw error;
        return NextResponse.json({ received: true, membership: true });
      } catch (error) {
        console.error("Stripe membership invoice webhook failed:", error);
        return NextResponse.json({ error: "Membership invoice webhook failed." }, { status: 500 });
      }
    }
  }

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

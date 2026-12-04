import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancelPreviousMemberships } from "@/lib/subscriptions-server";

export const runtime = "nodejs";

function addBillingPeriod(start: Date, interval: string) {
  const end = new Date(start);
  if (interval === "monthly") end.setMonth(end.getMonth() + 1);
  else if (interval === "quarterly") end.setMonth(end.getMonth() + 3);
  else if (interval === "6_months") end.setMonth(end.getMonth() + 6);
  else if (interval === "yearly") end.setFullYear(end.getFullYear() + 1);
  else if (interval === "2_years") end.setFullYear(end.getFullYear() + 2);
  else return null;
  return end;
}

export async function POST(request: Request) {
  let body: { planCode?: string; currency?: "EUR" | "MGA" };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (typeof body.planCode !== "string" || !/^[a-z0-9_-]{1,50}$/.test(body.planCode)) {
    return NextResponse.json({ error: "Choose a valid membership plan." }, { status: 400 });
  }
  const currency = body.currency === "MGA" ? "MGA" : "EUR";
  const userClient = await createUserClient();
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Sign in before choosing a plan." }, { status: 401 });

  const { data: plan, error: planError } = await userClient.from("plans")
    .select("id,code,name,price_eur,price_mga,billing_interval,is_active")
    .eq("code", body.planCode).eq("is_active", true).maybeSingle();
  if (planError || !plan) return NextResponse.json({ error: "This plan is not available." }, { status: 404 });

  const amount = currency === "MGA" ? Number(plan.price_mga) : Number(plan.price_eur);
  if (!Number.isFinite(amount) || amount < 0) return NextResponse.json({ error: "Invalid plan price." }, { status: 400 });
  if (amount === 0 && plan.code !== "free") return NextResponse.json({ error: "This plan has no configured price." }, { status: 400 });
  if (currency === "MGA" && amount > 0 && amount < 300) return NextResponse.json({ error: "PAPI requires a minimum membership payment of 300 MGA." }, { status: 400 });
  const admin = createAdminClient();
  const now = new Date();
  const interval = String(plan.billing_interval || "monthly");
  const end = plan.code === "free" ? null : addBillingPeriod(now, interval);
  const reference = "EMP-MEM-" + randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase();

  if (plan.code === "free" || amount === 0) {
    try { await cancelPreviousMemberships(admin, auth.user.id, null); } catch (error) { return NextResponse.json({error:error instanceof Error?error.message:"Could not replace the current membership."},{status:502}); }
    const { error } = await admin.from("subscriptions").insert({
      user_id: auth.user.id, plan_id: plan.id, provider: "manual", currency, checkout_reference: reference,
      status: "active", started_at: now.toISOString(), expires_at: end?.toISOString() || null,
    });
    if (error) return NextResponse.json({ error: "Could not activate the free plan." }, { status: 500 });
    return NextResponse.json({ url: (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin) + "/membership/success?reference=" + reference });
  }

  const { data: membership, error: membershipError } = await admin.from("subscriptions").insert({
    user_id: auth.user.id, plan_id: plan.id, provider: currency === "EUR" ? "stripe" : "papi", currency,
    checkout_reference: reference, status: "pending",
  }).select("id").single();
  if (membershipError || !membership) return NextResponse.json({ error: "Could not prepare this membership." }, { status: 500 });

  const { error: attemptError } = await admin.from("membership_payment_attempts").insert({
    user_id: auth.user.id, plan_id: plan.id, membership_subscription_id: membership.id,
    provider: currency === "EUR" ? "stripe" : "papi", merchant_reference: reference,
    amount, currency, status: "pending",
  });
  if (attemptError) return NextResponse.json({ error: "Could not create the membership payment record." }, { status: 500 });

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  if (currency === "EUR") {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
    const amountInCents = Math.round(amount * 100);
    if (!Number.isSafeInteger(amountInCents) || amountInCents < 50) return NextResponse.json({ error: "The EUR plan price is below Stripe's minimum." }, { status: 400 });
    const form = new URLSearchParams();
    const lifetime = interval === "lifetime";
    form.set("mode", lifetime ? "payment" : "subscription");
    form.set("success_url", origin + "/membership/success?reference=" + reference + "&session_id={CHECKOUT_SESSION_ID}");
    form.set("cancel_url", origin + "/pricing?cancelled=1");
    form.set("client_reference_id", reference);
    if (auth.user.email) form.set("customer_email", auth.user.email);
    form.set("line_items[0][price_data][currency]", "eur");
    form.set("line_items[0][price_data][unit_amount]", String(amountInCents));
    form.set("line_items[0][price_data][product_data][name]", "Edit Market Pro — " + plan.name);
    if (!lifetime) {
      const recurring = interval === "quarterly" || interval === "6_months"
        ? { unit: "month", count: interval === "quarterly" ? 3 : 6 }
        : interval === "2_years" ? { unit: "year", count: 2 }
        : interval === "yearly" ? { unit: "year", count: 1 }
        : { unit: "month", count: 1 };
      form.set("line_items[0][price_data][recurring][interval]", recurring.unit);
      form.set("line_items[0][price_data][recurring][interval_count]", String(recurring.count));
    }
    form.set("line_items[0][quantity]", "1");
    form.set("metadata[membership_subscription_id]", membership.id);
    form.set("metadata[membership_reference]", reference);
    form.set("metadata[plan_code]", plan.code);
    if (!lifetime) {
      form.set("subscription_data[metadata][membership_subscription_id]", membership.id);
      form.set("subscription_data[metadata][membership_reference]", reference);
      form.set("subscription_data[metadata][plan_code]", plan.code);
    }
    let session: any;
    try {
      const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST", headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(), cache: "no-store",
      });
      session = await response.json();
      if (!response.ok) return NextResponse.json({ error: session?.error?.message || "Stripe refused this membership checkout." }, { status: 502 });
    } catch { return NextResponse.json({ error: "Could not contact Stripe." }, { status: 502 }); }
    let checkoutUrl: URL;
    try { checkoutUrl = new URL(session.url); } catch { return NextResponse.json({ error: "Invalid Stripe checkout URL." }, { status: 502 }); }
    if (checkoutUrl.protocol !== "https:" || checkoutUrl.hostname !== "checkout.stripe.com") return NextResponse.json({ error: "Untrusted Stripe checkout URL." }, { status: 502 });
    const { error: updateError } = await admin.from("membership_payment_attempts")
      .update({ provider_reference: session.id }).eq("merchant_reference", reference);
    if (updateError) return NextResponse.json({ error: "Could not save Stripe checkout reference." }, { status: 500 });
    return NextResponse.json({ url: checkoutUrl.toString() });
  }

  const apiKey = process.env.PAPI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "PAPI is not configured." }, { status: 503 });
  const payload = {
    amount: Math.round(amount),
    clientName: auth.user.email || "Edit Market Pro customer",
    reference,
    description: ("Edit Market Pro membership — " + plan.name).slice(0, 255),
    successUrl: origin + "/membership/success?reference=" + reference,
    failureUrl: origin + "/pricing?payment=failed",
    notificationUrl: origin + "/api/webhooks/papi",
    validDuration: 168,
    payerEmail: auth.user.email,
  };
  let providerResponse: any;
  try {
    const response = await fetch("https://app.papi.mg/engine/api/payment-links", {
      method: "POST", headers: { "Content-Type": "application/json", Token: apiKey },
      body: JSON.stringify(payload), cache: "no-store",
    });
    providerResponse = await response.json();
    if (!response.ok) return NextResponse.json({ error: providerResponse?.message || "PAPI refused this membership payment." }, { status: 502 });
  } catch { return NextResponse.json({ error: "Could not contact PAPI." }, { status: 502 }); }
  const result = providerResponse?.data || providerResponse;
  if (typeof result?.paymentLink !== "string" || typeof result?.notificationToken !== "string") {
    return NextResponse.json({ error: "PAPI returned an incomplete payment link." }, { status: 502 });
  }
  let paymentUrl: URL;
  try { paymentUrl = new URL(result.paymentLink); } catch { return NextResponse.json({ error: "Invalid PAPI payment URL." }, { status: 502 }); }
  if (paymentUrl.protocol !== "https:" || paymentUrl.hostname !== "payment-form.papi.mg") return NextResponse.json({ error: "Untrusted PAPI payment URL." }, { status: 502 });
  const { error: tokenError } = await admin.from("membership_payment_attempts").update({
    notification_token: result.notificationToken, provider_reference: String(result.paymentReference || reference),
    expires_at: new Date(Date.now() + 168 * 60 * 60 * 1000).toISOString(),
  }).eq("merchant_reference", reference);
  if (tokenError) return NextResponse.json({ error: "Could not store PAPI verification data." }, { status: 500 });
  return NextResponse.json({ url: paymentUrl.toString() });
}

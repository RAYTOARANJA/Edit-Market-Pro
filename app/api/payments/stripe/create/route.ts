import { NextResponse } from "next/server";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Stripe or server-side Supabase credentials are not configured." }, { status: 503 });
  }

  let body: { slug?: string; acceptedDigitalDelivery?: boolean };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body.slug || typeof body.slug !== "string") {
    return NextResponse.json({ error: "A product slug is required." }, { status: 400 });
  }

  if (body.acceptedDigitalDelivery !== true) return NextResponse.json({ error: "You must accept immediate digital delivery before paying." }, { status: 400 });

  const userClient = await createUserClient();
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Sign in before checkout." }, { status: 401 });

  const { data: product } = await userClient.from("products").select("price_eur")
    .eq("slug", body.slug).eq("status", "published").maybeSingle();
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (Number(product.price_eur) < 0.5) return NextResponse.json({ error: "Stripe requires a minimum EUR payment of 0.50." }, { status: 400 });

  const { data: orderId, error: orderError } = await userClient.rpc("create_pending_order", {
    p_product_slug: body.slug,
    p_currency: "EUR",
    p_provider: "stripe",
  });
  if (orderError || !orderId) {
    return NextResponse.json({ error: orderError?.message || "Unable to create order." }, { status: 400 });
  }

  const admin = createAdminClient();
  const acceptedAt = new Date().toISOString();
  const { error: consentError } = await admin.from("orders").update({ digital_delivery_accepted: true, digital_delivery_accepted_at: acceptedAt, digital_delivery_acceptance_text: "J’accepte la livraison immédiate du contenu numérique et je renonce au droit de rétractation." }).eq("id", orderId).eq("user_id", auth.user.id);
  if (consentError) return NextResponse.json({ error: "Unable to save digital delivery consent." }, { status: 500 });

  const [{ data: order }, { data: item }] = await Promise.all([
    userClient.from("orders").select("id,order_number,total,customer_email").eq("id", orderId).single(),
    userClient.from("order_items").select("product_title").eq("order_id", orderId).limit(1).single(),
  ]);
  if (!order || !item) return NextResponse.json({ error: "Order details could not be loaded." }, { status: 500 });

  const amountInCents = Math.round(Number(order.total) * 100);
  if (!Number.isSafeInteger(amountInCents) || amountInCents < 50) {
    return NextResponse.json({ error: "The EUR amount is below Stripe's minimum or invalid." }, { status: 400 });
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", origin + "/payment/success?order=" + encodeURIComponent(order.order_number) + "&session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url", origin + "/payment/failure?order=" + encodeURIComponent(order.order_number));
  form.set("client_reference_id", order.order_number);
  if (order.customer_email || auth.user.email) form.set("customer_email", order.customer_email || auth.user.email || "");
  form.set("line_items[0][price_data][currency]", "eur");
  form.set("line_items[0][price_data][unit_amount]", String(amountInCents));
  form.set("line_items[0][price_data][product_data][name]", item.product_title);
  form.set("line_items[0][quantity]", "1");
  form.set("metadata[order_id]", order.id);
  form.set("metadata[order_number]", order.order_number);
  form.set("payment_intent_data[metadata][order_id]", order.id);
  form.set("payment_intent_data[metadata][order_number]", order.order_number);

  let session: any;
  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      cache: "no-store",
    });
    session = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: session?.error?.message || "Stripe rejected the checkout request." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Could not contact Stripe. Your order remains pending." }, { status: 502 });
  }

  if (typeof session.url !== "string" || typeof session.id !== "string") {
    return NextResponse.json({ error: "Stripe returned an incomplete checkout session." }, { status: 502 });
  }

  try {
    const { error } = await admin.from("payments").update({
      provider_reference: session.id,
      provider_payload: { checkout_session_id: session.id },
    }).eq("order_id", order.id).eq("provider", "stripe");
    if (error) throw error;
  } catch {
    return NextResponse.json({ error: "Stripe session created, but its reference could not be stored." }, { status: 500 });
  }

  return NextResponse.json({ url: session.url, orderNumber: order.order_number });
}

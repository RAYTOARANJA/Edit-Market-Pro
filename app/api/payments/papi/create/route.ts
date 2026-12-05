import { NextResponse } from "next/server";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const apiKey = process.env.PAPI_API_KEY;
  if (!apiKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "PAPI or server-side Supabase credentials are not configured." }, { status: 503 });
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

  const { data: product } = await userClient.from("products").select("price_mga")
    .eq("slug", body.slug).eq("status", "published").maybeSingle();
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (Number(product.price_mga) < 300) return NextResponse.json({ error: "PAPI requires a minimum payment of 300 MGA." }, { status: 400 });

  const { data: profile } = await userClient.from("profiles")
    .select("full_name,whatsapp_number")
    .eq("id", auth.user.id)
    .maybeSingle();

  const { data: orderId, error: orderError } = await userClient.rpc("create_pending_order", {
    p_product_slug: body.slug,
    p_currency: "MGA",
    p_provider: "papi",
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

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const validDurationHours = 168;
  const payload = {
    amount: Math.round(Number(order.total)),
    clientName: profile?.full_name || auth.user.email || "Edit Market Pro customer",
    reference: order.order_number,
    description: ("Edit Market Pro — " + item.product_title).slice(0, 255),
    successUrl: origin + "/payment/success?order=" + encodeURIComponent(order.order_number),
    failureUrl: origin + "/payment/failure?order=" + encodeURIComponent(order.order_number),
    notificationUrl: origin + "/api/webhooks/papi",
    validDuration: validDurationHours,
    payerEmail: order.customer_email || auth.user.email,
    ...(profile?.whatsapp_number ? { payerPhone: profile.whatsapp_number } : {}),
  };

  let providerResponse: any;
  try {
    const response = await fetch("https://app.papi.mg/engine/api/payment-links", {
      method: "POST",
      headers: { "Content-Type": "application/json", Token: apiKey },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    providerResponse = await response.json();
    if (!response.ok) {
      const providerError = providerResponse?.error?.message || providerResponse?.message || providerResponse?.error;
      return NextResponse.json({ error: providerError || "PAPI rejected the payment request." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Could not contact PAPI. Your order remains pending." }, { status: 502 });
  }

  const result = providerResponse?.data || providerResponse;
  const paymentLink = result?.paymentLink;
  const notificationToken = result?.notificationToken;
  if (typeof paymentLink !== "string" || typeof notificationToken !== "string") {
    return NextResponse.json({ error: "PAPI returned an incomplete payment response." }, { status: 502 });
  }

  let paymentUrl: URL;
  try { paymentUrl = new URL(paymentLink); } catch {
    return NextResponse.json({ error: "PAPI returned an invalid payment URL." }, { status: 502 });
  }
  if (paymentUrl.protocol !== "https:" || paymentUrl.hostname !== "payment-form.papi.mg") {
    return NextResponse.json({ error: "PAPI returned an untrusted payment URL." }, { status: 502 });
  }

  try {
    const [{ error: tokenError }, { error: paymentError }] = await Promise.all([
      admin.from("papi_payment_tokens").upsert({
        order_id: order.id,
        notification_token: notificationToken,
        expires_at: new Date(Date.now() + validDurationHours * 60 * 60 * 1000).toISOString(),
      }),
      admin.from("payments").update({
        provider_reference: String(result.paymentReference || order.order_number),
        provider_payload: { payment_link_created: true },
      }).eq("order_id", order.id).eq("provider", "papi"),
    ]);
    if (tokenError || paymentError) {
      return NextResponse.json({ error: "Payment link created, but could not safely store its verification data." }, { status: 500 });
    }
  } catch {
    return NextResponse.json({ error: "Server-side Supabase credentials are not configured." }, { status: 503 });
  }

  return NextResponse.json({ url: paymentUrl.toString(), orderNumber: order.order_number });
}

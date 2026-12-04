import { NextResponse } from "next/server";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const apiKey = process.env.PAPI_API_KEY;
  if (!apiKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "PAPI recovery is not configured." }, { status: 503 });
  }

  let body: { orderNumber?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (typeof body.orderNumber !== "string" || !/^EMP-[A-Z0-9]{10}$/.test(body.orderNumber)) {
    return NextResponse.json({ error: "Invalid order reference." }, { status: 400 });
  }

  const userClient = await createUserClient();
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ error: "Sign in to recover this order." }, { status: 401 });

  try {
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id,order_number,user_id,status")
      .eq("order_number", body.orderNumber)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found for this account." }, { status: 404 });
    if (order.status === "paid") return NextResponse.json({ paid: true, orderNumber: order.order_number });
    if (!["pending", "failed"].includes(order.status)) return NextResponse.json({ paid: false, status: order.status });

    const [{ data: payment, error: paymentError }, { data: tokenRow, error: tokenError }] = await Promise.all([
      admin.from("payments").select("id,status,amount,currency,provider").eq("order_id", order.id).eq("provider", "papi").maybeSingle(),
      admin.from("papi_payment_tokens").select("notification_token,expires_at").eq("order_id", order.id).maybeSingle(),
    ]);
    if (paymentError || tokenError) throw paymentError || tokenError;
    if (!payment || !tokenRow) return NextResponse.json({ paid: false, status: "pending" });

    const response = await fetch("https://app.papi.mg/engine/api/payment-links/" + encodeURIComponent(order.order_number), {
      method: "GET",
      headers: { Token: apiKey, Accept: "application/json" },
      cache: "no-store",
    });
    const providerResponse = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: providerResponse?.error?.message || "PAPI could not retrieve this payment." }, { status: 502 });
    }
    const result = providerResponse?.data || providerResponse;
    if (result?.merchantPaymentReference !== order.order_number || result?.notificationToken !== tokenRow.notification_token) {
      return NextResponse.json({ error: "PAPI payment reference verification failed." }, { status: 401 });
    }
    if (result.currency !== "MGA" || payment.currency !== "MGA" || Number(result.amount) !== Number(payment.amount)) {
      return NextResponse.json({ error: "PAPI amount or currency does not match this order." }, { status: 400 });
    }

    if (result.linkStatus !== "PAID" || result.paymentStatus !== "SUCCESS") {
      return NextResponse.json({ paid: false, status: result.paymentStatus || result.linkStatus || "pending" });
    }

    const now = new Date().toISOString();
    const { error: paymentUpdateError } = await admin.from("payments").update({
      status: "succeeded",
      provider_reference: result.papiPaymentReference,
      provider_payload: { payment_method: result.paymentMethod || null, message: result.message || null, recovered_from_papi: true },
      paid_at: now,
    }).eq("id", payment.id);
    if (paymentUpdateError) throw paymentUpdateError;

    const { error: orderUpdateError } = await admin.from("orders").update({ status: "paid", paid_at: now }).eq("id", order.id);
    if (orderUpdateError) throw orderUpdateError;
    return NextResponse.json({ paid: true, orderNumber: order.order_number, recovered: true });
  } catch (error) {
    console.error("PAPI payment recovery failed:", error);
    return NextResponse.json({ error: "Unable to recover the payment status right now." }, { status: 500 });
  }
}

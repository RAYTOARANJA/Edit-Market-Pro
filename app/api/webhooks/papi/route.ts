import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type PapiNotification = {
  paymentStatus?: string;
  paymentReference?: string;
  merchantPaymentReference?: string;
  notificationToken?: string;
  amount?: number;
  currency?: string;
};

export async function POST(request: Request) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Webhook service is not configured." }, { status: 503 });
  }

  let notification: PapiNotification;
  try { notification = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid notification." }, { status: 400 });
  }

  const reference = notification.paymentReference;
  const token = notification.notificationToken;
  const status = notification.paymentStatus;
  if (!reference || !token || !status) {
    return NextResponse.json({ error: "Missing payment reference, token or status." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id,status,total,currency")
      .eq("order_number", reference)
      .maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Unknown order reference." }, { status: 404 });

    const [{ data: tokenRow }, { data: payment }] = await Promise.all([
      admin.from("papi_payment_tokens").select("notification_token,expires_at").eq("order_id", order.id).maybeSingle(),
      admin.from("payments").select("id,status,amount,currency").eq("order_id", order.id).eq("provider", "papi").maybeSingle(),
    ]);

    if (!tokenRow || !payment || tokenRow.notification_token !== token) {
      return NextResponse.json({ error: "Notification verification failed." }, { status: 401 });
    }
    if (tokenRow.expires_at && new Date(tokenRow.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Notification token expired." }, { status: 401 });
    }
    if (notification.currency !== "MGA" || payment.currency !== "MGA" ||
        Number(notification.amount) !== Number(payment.amount)) {
      return NextResponse.json({ error: "Payment amount or currency mismatch." }, { status: 400 });
    }

    if (payment.status === "succeeded" && order.status === "paid") {
      return NextResponse.json({ received: true, duplicate: true });
    }

    if (status === "PENDING") return NextResponse.json({ received: true });
    if (status !== "SUCCESS" && status !== "FAILED") {
      return NextResponse.json({ error: "Unsupported payment status." }, { status: 400 });
    }

    const paid = status === "SUCCESS";
    const now = new Date().toISOString();
    const { error: paymentUpdateError } = await admin.from("payments").update({
      status: paid ? "succeeded" : "failed",
      provider_reference: notification.merchantPaymentReference || reference,
      paid_at: paid ? now : null,
    }).eq("id", payment.id);
    if (paymentUpdateError) throw paymentUpdateError;

    const { error: orderUpdateError } = await admin.from("orders").update({
      status: paid ? "paid" : "failed",
      paid_at: paid ? now : null,
    }).eq("id", order.id);
    if (orderUpdateError) throw orderUpdateError;

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("PAPI webhook processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}

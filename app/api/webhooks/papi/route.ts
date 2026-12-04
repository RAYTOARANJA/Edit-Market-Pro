import { createHmac, timingSafeEqual } from "node:crypto";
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
  paymentMethod?: string;
  message?: string | null;
};

function verifyPapiSignature(rawBody: Buffer, signatureHeader: string, secret: string) {
  const parts = signatureHeader.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signature = parts.find((part) => part.startsWith("v1="))?.slice(3);
  if (!timestamp || !/^\d{1,18}$/.test(timestamp) || !signature || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const timestampNumber = Number(timestamp);
  if (!Number.isSafeInteger(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false;
  const expected = createHmac("sha256", secret).update(timestamp + ".", "utf8").update(rawBody).digest();
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function POST(request: Request) {
  const signingSecret = process.env.PAPI_WEBHOOK_SECRET;
  if (!signingSecret || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Webhook service is not configured." }, { status: 503 });

  const rawBody = Buffer.from(await request.arrayBuffer());
  const signature = request.headers.get("x-papi-signature") || "";
  if (!verifyPapiSignature(rawBody, signature, signingSecret)) return NextResponse.json({ error: "Invalid PAPI notification signature." }, { status: 401 });

  let notification: PapiNotification;
  try { notification = JSON.parse(rawBody.toString("utf8")); } catch { return NextResponse.json({ error: "Invalid notification." }, { status: 400 }); }

  const reference = notification.merchantPaymentReference;
  const token = notification.notificationToken;
  const papiPaymentReference = notification.paymentReference;
  const status = notification.paymentStatus;
  if (!reference || !token || !papiPaymentReference || !status) return NextResponse.json({ error: "Missing merchant reference, payment reference, token or status." }, { status: 400 });

  try {
    const admin = createAdminClient();
    const { data: membershipAttempt } = await admin.from("membership_payment_attempts")
      .select("id,user_id,plan_id,membership_subscription_id,notification_token,amount,currency,status")
      .eq("merchant_reference", reference).maybeSingle();
    if (membershipAttempt) {
      if (membershipAttempt.notification_token !== token) return NextResponse.json({ error: "Membership notification token verification failed." }, { status: 401 });
      if (notification.currency !== "MGA" || membershipAttempt.currency !== "MGA" || Number(notification.amount) !== Number(membershipAttempt.amount)) {
        return NextResponse.json({ error: "Membership payment amount or currency mismatch." }, { status: 400 });
      }
      if (status === "PENDING") return NextResponse.json({ received: true });
      if (status !== "SUCCESS" && status !== "FAILED") return NextResponse.json({ error: "Unsupported membership payment status." }, { status: 400 });
      if (membershipAttempt.status === "succeeded") return NextResponse.json({ received: true, duplicate: true });
      const paid = status === "SUCCESS";
      const now = new Date();
      const { error: attemptUpdateError } = await admin.from("membership_payment_attempts").update({
        status: paid ? "succeeded" : "failed", provider_reference: papiPaymentReference, paid_at: paid ? now.toISOString() : null,
      }).eq("id", membershipAttempt.id);
      if (attemptUpdateError) throw attemptUpdateError;
      if (membershipAttempt.membership_subscription_id) {
        if (paid) await admin.from("membership_subscriptions").update({status:"expired",updated_at:now.toISOString()}).eq("user_id",membershipAttempt.user_id).eq("status","active").neq("id",membershipAttempt.membership_subscription_id);
        let periodEnd: Date | null = null;
        if (paid) {
          const { data: plan } = await admin.from("plans").select("billing_interval").eq("id", membershipAttempt.plan_id).maybeSingle();
          periodEnd = new Date(now);
          const interval = String(plan?.billing_interval || "monthly");
          if (interval === "monthly") periodEnd.setMonth(periodEnd.getMonth()+1);
          else if (interval === "quarterly") periodEnd.setMonth(periodEnd.getMonth()+3);
          else if (interval === "6_months") periodEnd.setMonth(periodEnd.getMonth()+6);
          else if (interval === "yearly") periodEnd.setFullYear(periodEnd.getFullYear()+1);
          else if (interval === "2_years") periodEnd.setFullYear(periodEnd.getFullYear()+2);
          else periodEnd = null;
        }
        const { error: subscriptionUpdateError } = await admin.from("membership_subscriptions").update({
          status: paid ? "active" : "expired",
          current_period_start: paid ? now.toISOString() : null,
          current_period_end: paid ? periodEnd?.toISOString() || null : null,
          updated_at: now.toISOString(),
        }).eq("id", membershipAttempt.membership_subscription_id);
        if (subscriptionUpdateError) throw subscriptionUpdateError;
      }
      return NextResponse.json({ received: true, membership: true });
    }

    const { data: order, error: orderError } = await admin.from("orders").select("id,status,total,currency").eq("order_number", reference).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Unknown merchant order reference." }, { status: 404 });

    const [{ data: tokenRow }, { data: payment }] = await Promise.all([
      admin.from("papi_payment_tokens").select("notification_token").eq("order_id", order.id).maybeSingle(),
      admin.from("payments").select("id,status,amount,currency").eq("order_id", order.id).eq("provider", "papi").maybeSingle(),
    ]);
    if (!tokenRow || !payment || tokenRow.notification_token !== token) return NextResponse.json({ error: "Notification token verification failed." }, { status: 401 });
    if (notification.currency !== "MGA" || payment.currency !== "MGA" || Number(notification.amount) !== Number(payment.amount)) return NextResponse.json({ error: "Payment amount or currency mismatch." }, { status: 400 });

    if (status === "PENDING") return NextResponse.json({ received: true });
    if (status !== "SUCCESS" && status !== "FAILED") return NextResponse.json({ error: "Unsupported payment status." }, { status: 400 });
    if (status === "FAILED" && (payment.status === "succeeded" || order.status === "paid")) {
      return NextResponse.json({ received: true, duplicate: true, protectedPaidOrder: true });
    }

    const paid = status === "SUCCESS";
    const now = new Date().toISOString();
    const { error: paymentUpdateError } = await admin.from("payments").update({
      status: paid ? "succeeded" : "failed",
      provider_reference: papiPaymentReference,
      provider_payload: { payment_method: notification.paymentMethod || null, message: notification.message || null, merchant_payment_reference: reference },
      paid_at: paid ? now : null,
    }).eq("id", payment.id);
    if (paymentUpdateError) throw paymentUpdateError;

    const { error: orderUpdateError } = await admin.from("orders").update({ status: paid ? "paid" : "failed", paid_at: paid ? now : null }).eq("id", order.id);
    if (orderUpdateError) throw orderUpdateError;
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("PAPI webhook processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}

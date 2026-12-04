import { NextResponse } from "next/server";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function pdfEscape(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function makePdf(lines: string[]) {
  const commands = ["BT", "/F1 16 Tf", "50 790 Td", "(" + pdfEscape(lines[0] || "Edit Market Pro Receipt") + ") Tj", "/F1 10 Tf", "0 -28 Td", "14 TL"];
  for (const line of lines.slice(1)) commands.push("(" + pdfEscape(line) + ") Tj", "T*");
  commands.push("ET");
  const stream = commands.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + Buffer.byteLength(stream, "binary") + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "binary"));
    pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const xrefOffset = Buffer.byteLength(pdf, "binary");
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, "0") + " 00000 n \n";
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  return Buffer.from(pdf, "binary");
}

export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const userClient = await createUserClient();
  const { data: auth } = await userClient.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: profile } = await userClient.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  const verifiedAdmin = auth.user.email?.toLowerCase() === "editmarketpronew@gmail.com" && Boolean(auth.user.email_confirmed_at);
  if (profile?.role !== "admin" || !verifiedAdmin) {
    return NextResponse.json({ error: "Verified administrator access required." }, { status: 403 });
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Receipt service is not configured." }, { status: 503 });

  const admin = createAdminClient();
  const { data: order, error } = await admin.from("orders")
    .select("id,order_number,status,currency,subtotal,total,customer_email,created_at,paid_at,user_id")
    .eq("id", orderId)
    .maybeSingle();
  if (error || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "paid" || !order.paid_at) {
    return NextResponse.json({ error: "A receipt is available only for a confirmed paid order." }, { status: 409 });
  }

  const [{ data: items, error: itemsError }, { data: payments, error: paymentsError }, { data: customer, error: customerError }] = await Promise.all([
    admin.from("order_items").select("product_title,quantity,unit_price,currency").eq("order_id", order.id),
    admin.from("payments").select("provider,status,amount,currency,provider_reference,paid_at").eq("order_id", order.id),
    admin.from("profiles").select("full_name,email,whatsapp_number").eq("id", order.user_id).maybeSingle(),
  ]);
  if (itemsError || paymentsError || customerError) {
    return NextResponse.json({ error: "Receipt details could not be loaded." }, { status: 500 });
  }
  if (!payments?.some((payment: any) => payment.status === "succeeded")) {
    return NextResponse.json({ error: "No confirmed successful payment is attached to this order." }, { status: 409 });
  }

  const lines = [
    "EDIT MARKET PRO — PAYMENT RECEIPT",
    "Receipt / Order: " + order.order_number,
    "Status: " + String(order.status).toUpperCase(),
    "Created: " + new Date(order.created_at).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC",
    "Paid at: " + new Date(order.paid_at).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC",
    "Customer: " + (customer?.full_name || "Customer"),
    "Email: " + (customer?.email || order.customer_email || "Not provided"),
    "WhatsApp: " + (customer?.whatsapp_number || "Not provided"),
    "----------------------------------------------",
    "ITEMS",
    ...(items || []).map((item: any) => String(item.product_title) + " x" + item.quantity + " — " + item.unit_price + " " + item.currency),
    "----------------------------------------------",
    "Subtotal: " + order.subtotal + " " + order.currency,
    "Total: " + order.total + " " + order.currency,
    "Payment method: " + ((payments || []).map((payment: any) => payment.provider).join(", ") || "Not recorded"),
    "Payment status: " + ((payments || []).map((payment: any) => payment.status).join(", ") || "Not recorded"),
    "",
    "Thank you for choosing Edit Market Pro.",
    "This receipt is generated electronically.",
  ];
  const pdf = makePdf(lines);
  return new NextResponse(pdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=receipt-" + order.order_number + ".pdf",
      "Cache-Control": "no-store",
    },
  });
}

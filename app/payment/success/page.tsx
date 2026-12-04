"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, RefreshCw, Download, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type OrderStatus = "checking" | "signed-out" | "paid" | "pending" | "failed" | "not-found" | "unavailable";

export default function PaymentSuccessPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [status, setStatus] = useState<OrderStatus>("checking");
  const [loading, setLoading] = useState(false);

  const check = async (reference: string) => {
    if (!reference) { setStatus("not-found"); return; }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) { setStatus("signed-out"); return; }

      const { data, error } = await supabase.from("orders")
        .select("status,payments(provider,status)")
        .eq("order_number", reference).eq("user_id", auth.user.id).maybeSingle();
      if (error) { setStatus("unavailable"); return; }
      if (!data) { setStatus("not-found"); return; }

      let nextStatus = data.status as OrderStatus;
      const isPapiOrder = Array.isArray(data.payments) && data.payments.some((payment: any) => payment.provider === "papi");
      if (isPapiOrder && (nextStatus === "pending" || nextStatus === "failed")) {
        try {
          const recovery = await fetch("/api/payments/papi/reconcile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderNumber: reference }),
            cache: "no-store",
          });
          if (recovery.ok) {
            const recovered = await recovery.json();
            if (recovered.paid) nextStatus = "paid";
          }
        } catch {
          // Keep the order unpaid unless PAPI or its signed webhook confirms payment.
        }
      }
      setStatus(nextStatus);
    } catch { setStatus("unavailable"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("order") || "";
    setOrderNumber(reference);
    if (reference) void check(reference);
    else setStatus("not-found");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginUrl = "/login?next=" + encodeURIComponent("/payment/success?order=" + orderNumber);
  const message = status === "paid"
    ? "Paiement confirmé. Tes téléchargements sont disponibles dans ton compte."
    : status === "pending" || status === "checking"
      ? "Le prestataire vérifie encore le paiement. Aucun téléchargement n'est débloqué avant confirmation."
      : status === "failed"
        ? "Le paiement n'a pas été confirmé. Tu peux revenir à la marketplace."
        : status === "signed-out"
          ? "Reconnecte-toi avec le compte utilisé lors de l'achat. Nous retrouverons ensuite cette commande."
          : status === "not-found"
            ? "Cette commande n'est pas accessible avec ce compte. Vérifie que tu utilises le compte associé à l'achat."
            : "Impossible de vérifier la commande pour le moment. Réessaie dans quelques instants.";

  return <div className="auth-wrap"><div className="auth-card">
    <span className="eyebrow">PAYMENT CONFIRMATION</span>
    <h1>{status === "paid" ? "Payment confirmed." : status === "signed-out" ? "Sign in to find your order." : "We are checking your payment."}</h1>
    <div className="notice"><CheckCircle2 size={16} style={{ display: "inline", marginRight: 7 }} />{message}</div>
    {orderNumber && <p className="muted" style={{ marginTop: 12 }}>Order: {orderNumber}</p>}
    {status === "signed-out" && <Link href={loginUrl} className="btn btn-primary" style={{ width: "100%", marginTop: 16 }}><LogIn size={15} /> Sign in and return to this order</Link>}
    {status === "not-found" && <Link href={loginUrl} className="btn btn-primary" style={{ width: "100%", marginTop: 16 }}><LogIn size={15} /> Sign in with another account</Link>}
    <button className="btn btn-secondary" style={{ width: "100%", marginTop: 16 }} disabled={loading || !orderNumber} onClick={() => void check(orderNumber)}><RefreshCw size={14} /> {loading ? "Checking…" : "Check payment status"}</button>
    {status === "paid" && <Link href="/downloads" className="btn btn-primary" style={{ width: "100%", marginTop: 12 }}><Download size={15} /> My downloads</Link>}
    <Link href="/orders" className="btn btn-secondary" style={{ width: "100%", marginTop: 12 }}>My orders</Link>
    <Link href="/marketplace" className="btn btn-secondary" style={{ width: "100%", marginTop: 12 }}>Back to marketplace</Link>
  </div></div>;
}

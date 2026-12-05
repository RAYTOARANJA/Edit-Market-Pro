"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price_eur: number;
  price_mga: number;
  thumbnail_url: string | null;
};

export default function CheckoutPage() {
  const [slug, setSlug] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [currency, setCurrency] = useState<"EUR" | "MGA">("EUR");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [acceptDigitalDelivery, setAcceptDigitalDelivery] = useState(false);

  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get("product") || "");
    const savedCurrency = localStorage.getItem("emp-currency");
    if (savedCurrency === "MGA" || savedCurrency === "EUR") setCurrency(savedCurrency);
  }, []);

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      setMessage("Aucun produit sélectionné. Retourne à la marketplace pour choisir un produit.");
      setLoading(false);
      return;
    }
    const load = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("products")
        .select("id,slug,title,description,price_eur,price_mga,thumbnail_url")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (error) setMessage(error.message);
      setProduct(data as Product | null);
      setLoading(false);
    };
    load().catch(() => {
      setMessage("Impossible de charger le produit.");
      setLoading(false);
    });
  }, [slug]);

  async function startPayment() {
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = "/login?next=" + encodeURIComponent("/checkout?product=" + slug);
      return;
    }

    try {
      const endpoint = currency === "MGA" ? "/api/payments/papi/create" : "/api/payments/stripe/create";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, acceptedDigitalDelivery: acceptDigitalDelivery }),
      });
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || "Unable to start payment.");
      window.location.assign(result.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Payment could not be started.");
      setBusy(false);
    }
  }

  const amount = product ? (currency === "MGA" ? Number(product.price_mga) : Number(product.price_eur)) : 0;
  const formatted = currency === "MGA"
    ? new Intl.NumberFormat("fr-FR").format(amount) + " Ar"
    : new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(amount);

  return <div className="auth-wrap"><div className="auth-card">
    <span className="eyebrow">ORDER CHECKOUT</span><h1>Review your order.</h1>
    {loading ? <p className="notice">Loading product…</p> : !product ? <div className="notice">{message || "Produit introuvable."}<Link href="/marketplace"> Retour au catalogue</Link></div> : <>
      <div className="stat-card" style={{ marginTop: 20 }}>
        <strong>{product.title}</strong><p>{product.description}</p><div className="amount">{formatted}</div>
      </div>
      <div className="field" style={{ marginTop: 20 }}><label>Payment currency</label>
        <select value={currency} onChange={e => { setCurrency(e.target.value as "EUR" | "MGA"); setMessage(""); }}>
          <option value="EUR">EUR — International (Stripe)</option>
          <option value="MGA">MGA — Madagascar (PAPI)</option>
        </select>
      </div>
      <div className="notice"><ShieldCheck size={15} style={{ display: "inline", marginRight: 6 }} />
        {currency === "MGA"
          ? "Paiement sécurisé via PAPI : MVola, Airtel Money, Orange Money et carte BRED/Visa si ces moyens sont activés sur votre boutique PAPI."
          : "Paiement sécurisé par carte via Stripe. Le montant est calculé côté serveur à partir du prix EUR enregistré."}
      </div>
      <label style={{display:"flex",alignItems:"flex-start",gap:10,marginTop:18,lineHeight:1.6,fontSize:13}}><input type="checkbox" checked={acceptDigitalDelivery} onChange={event=>setAcceptDigitalDelivery(event.target.checked)} style={{marginTop:4}}/><span>J’accepte la livraison immédiate du contenu numérique et je renonce au droit de rétractation.</span></label>
      <button className="btn btn-primary" style={{ width: "100%", marginTop: 20 }} disabled={busy || amount <= 0 || !acceptDigitalDelivery} onClick={startPayment}>
        {busy ? "Redirecting to secure payment…" : currency === "MGA" ? "Continue with PAPI" : "Continue with Stripe"}
      </button>
      {message && <p className="notice" role="status" style={{ marginTop: 14 }}>{message}</p>}
    </>}
    <Link href="/marketplace" className="btn btn-secondary" style={{ width: "100%", marginTop: 16 }}><ArrowLeft size={15} /> Return to marketplace</Link>
    <p style={{ fontSize: 11, marginTop: 14 }}><LockKeyhole size={12} style={{ display: "inline", marginRight: 5 }} /> Le téléchargement est débloqué uniquement après confirmation serveur du paiement.</p>
  </div></div>;
}

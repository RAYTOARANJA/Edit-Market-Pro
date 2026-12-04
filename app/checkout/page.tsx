"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, LockKeyhole } from "lucide-react";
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
  const [provider, setProvider] = useState<"stripe" | "papi">("papi");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get("product") || "");
    const savedCurrency = localStorage.getItem("emp-currency");
    if (savedCurrency === "MGA" || savedCurrency === "EUR") setCurrency(savedCurrency);
  }, []);

  useEffect(() => {
    if (!slug) return;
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

  async function createOrder() {
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = "/login?next=" + encodeURIComponent("/checkout?product=" + slug);
      return;
    }
    const { data, error } = await supabase.rpc("create_pending_order", {
      p_product_slug: slug,
      p_currency: currency,
      p_provider: provider,
    });
    if (error) {
      setMessage("Impossible de créer la commande : " + error.message);
      setBusy(false);
      return;
    }
    setOrderId(data as string);
    setMessage("Commande créée et enregistrée en attente. Le paiement en ligne n'est pas encore activé : aucun débit n'a été effectué. Ne considère pas cette commande comme payée.");
    setBusy(false);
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
      <div className="field" style={{ marginTop: 20 }}><label>Currency</label>
        <select value={currency} onChange={e => { setCurrency(e.target.value as "EUR" | "MGA"); setOrderId(""); }}>
          <option value="EUR">EUR — International</option><option value="MGA">MGA — Madagascar</option>
        </select>
      </div>
      <div className="field"><label>Payment method (gateway activation pending)</label>
        <select value={provider} onChange={e => setProvider(e.target.value as "stripe" | "papi")}>
          <option value="papi">PAPI — Madagascar mobile money</option><option value="stripe">Stripe — International</option>
        </select>
      </div>
      <div className="notice"><ShieldAlert size={15} style={{ display: "inline", marginRight: 6 }} /> Les passerelles Stripe et PAPI nécessitent encore leurs identifiants marchands et leurs webhooks sécurisés. Cette étape enregistre uniquement une commande en attente.</div>
      <button className="btn btn-primary" style={{ width: "100%", marginTop: 20 }} disabled={busy || !!orderId} onClick={createOrder}>{busy ? "Creating order…" : "Create pending order"}</button>
      {orderId && <p className="notice" style={{ marginTop: 14 }}>Order reference: {orderId}</p>}
      {message && <p className="notice" role="status" style={{ marginTop: 14 }}>{message}</p>}
    </>}
    <Link href="/marketplace" className="btn btn-secondary" style={{ width: "100%", marginTop: 16 }}><ArrowLeft size={15} /> Return to marketplace</Link>
    <p style={{ fontSize: 11, marginTop: 14 }}><LockKeyhole size={12} style={{ display: "inline", marginRight: 5 }} /> Aucun téléchargement n'est débloqué avant confirmation serveur du paiement.</p>
  </div></div>;
}

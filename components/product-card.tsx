"use client";

import Link from "next/link";
import { Heart, ArrowUpRight, Star, Image as ImageIcon } from "lucide-react";
import { Product, formatPrice } from "@/lib/catalog";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import MediaPlayer from "@/components/media-player";

export default function ProductCard({ product }: { product: Product }) {
  const [currency, setCurrency] = useState<"MGA" | "EUR">("EUR");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const syncCurrency = () => {
      const value = localStorage.getItem("emp-currency");
      if (value === "MGA" || value === "EUR") setCurrency(value);
    };
    const loadSaved = async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { setSaved(false); return; }
      const { data } = await supabase.from("wishlist_items")
        .select("product_id")
        .eq("user_id", auth.user.id)
        .eq("product_id", product.id)
        .maybeSingle();
      setSaved(Boolean(data));
    };
    syncCurrency();
    loadSaved();
    window.addEventListener("emp-currency-change", syncCurrency);
    return () => window.removeEventListener("emp-currency-change", syncCurrency);
  }, [product.id]);

  const toggle = async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = "/login?next=" + encodeURIComponent("/marketplace");
      return;
    }
    if (saved) {
      const { error } = await supabase.from("wishlist_items")
        .delete().eq("user_id", auth.user.id).eq("product_id", product.id);
      if (!error) setSaved(false);
    } else {
      const { error } = await supabase.from("wishlist_items")
        .insert({ user_id: auth.user.id, product_id: product.id });
      if (!error) setSaved(true);
    }
  };

  return <article className="product-card">
    <Link href={"/product/" + product.slug} className="product-image-wrap">
      {product.image
        ? <img src={product.image} alt={product.title} className="product-image" loading="lazy" />
        : product.preview
          ? <MediaPlayer url={product.preview} title={product.title + " preview"} className="product-card-preview" controls={false} autoPlay muted loop />
          : <span className="product-image-placeholder" aria-hidden="true"><ImageIcon size={28}/></span>}
      <span className="image-overlay"></span>
      {product.preview && <span className="product-video-indicator" aria-label="Video preview"><span>▶</span> VIDEO</span>}
      {product.badge && <span className="product-badge">{product.badge}</span>}
      <span className="quick-view">View details <ArrowUpRight size={15}/></span>
    </Link>
    <button className={"save-button " + (saved ? "is-saved" : "")} onClick={toggle} aria-label="Save product"><Heart size={16} fill={saved ? "currentColor" : "none"}/></button>
    <div className="product-meta"><span>{product.category}</span><span className="rating"><Star size={12} fill="currentColor"/> {product.rating.toFixed(1)}</span></div>
    <Link href={"/product/" + product.slug} className="product-title">{product.title}</Link>
    <div className="product-bottom"><span className="product-software">{product.software}</span><strong>{formatPrice(currency === "MGA" ? product.priceMGA : product.priceEUR, currency)}</strong></div>
  </article>;
}

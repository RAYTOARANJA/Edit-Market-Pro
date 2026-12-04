"use client";

import Link from "next/link";
import { Heart, ArrowUpRight, Star } from "lucide-react";
import { Product, formatPrice } from "@/lib/catalog";
import { useEffect, useState } from "react";\nimport { createClient } from "@/lib/supabase/client";

export default function ProductCard({ product }: { product: Product }) {
  const [currency, setCurrency] = useState<"MGA" | "EUR">("EUR");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const syncCurrency = () => {
      const c = localStorage.getItem("emp-currency");
      if (c === "MGA" || c === "EUR") setCurrency(c);
    };
    syncCurrency();
    const wishlist = JSON.parse(localStorage.getItem("emp-wishlist") || "[]");
    setSaved(wishlist.includes(product.slug));
    window.addEventListener("emp-currency-change", syncCurrency);
    return () => window.removeEventListener("emp-currency-change", syncCurrency);
  }, [product.slug]);
  const toggle = () => {
    const wishlist: string[] = JSON.parse(localStorage.getItem("emp-wishlist") || "[]");
    const next = saved ? wishlist.filter(x => x !== product.slug) : [...wishlist, product.slug];
    localStorage.setItem("emp-wishlist", JSON.stringify(next)); setSaved(!saved);
  };
  return <article className="product-card">
    <Link href={"/product/" + product.slug} className="product-image-wrap">
      <img src={product.image} alt={product.title} className="product-image"/>
      <span className="image-overlay"></span>
      {product.badge && <span className="product-badge">{product.badge}</span>}
      <span className="quick-view">View details <ArrowUpRight size={15}/></span>
    </Link>
    <button className={"save-button " + (saved ? "is-saved" : "")} onClick={toggle} aria-label="Save product"><Heart size={16} fill={saved ? "currentColor" : "none"}/></button>
    <div className="product-meta"><span>{product.category}</span><span className="rating"><Star size={12} fill="currentColor"/> {product.rating.toFixed(1)}</span></div>
    <Link href={"/product/" + product.slug} className="product-title">{product.title}</Link>
    <div className="product-bottom"><span className="product-software">{product.software}</span><strong>{formatPrice(currency === "MGA" ? product.priceMGA : product.priceEUR, currency)}</strong></div>
  </article>;
}

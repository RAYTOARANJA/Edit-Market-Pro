"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/catalog";

export default function ProductPrice({ priceMGA, priceEUR }: { priceMGA: number; priceEUR: number }) {
  const [currency, setCurrency] = useState<"MGA" | "EUR">("EUR");
  useEffect(() => {
    const saved = localStorage.getItem("emp-currency");
    if (saved === "MGA" || saved === "EUR") setCurrency(saved);
    const sync = () => {
      const next = localStorage.getItem("emp-currency");
      if (next === "MGA" || next === "EUR") setCurrency(next);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  return <div className="detail-price">{formatPrice(currency === "MGA" ? priceMGA : priceEUR, currency)}<span>{currency === "MGA" ? " Madagascar" : " International"}</span></div>;
}

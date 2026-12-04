"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/catalog";

export default function ProductPrice({ priceMGA, priceEUR }: { priceMGA: number; priceEUR: number }) {
  const [currency, setCurrency] = useState<"MGA" | "EUR">("EUR");
  useEffect(() => {
    const sync = () => {
      const next = localStorage.getItem("emp-currency");
      if (next === "MGA" || next === "EUR") setCurrency(next);
    };
    sync();
    window.addEventListener("emp-currency-change", sync);
    return () => window.removeEventListener("emp-currency-change", sync);
  }, []);
  return <div className="detail-price">{formatPrice(currency === "MGA" ? priceMGA : priceEUR, currency)}<span>{currency === "MGA" ? " Madagascar" : " International"}</span></div>;
}

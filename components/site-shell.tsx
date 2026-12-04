"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search, ShoppingBag, UserRound, Menu, X, Globe2, Command } from "lucide-react";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [currency, setCurrency] = useState<"MGA" | "EUR">("EUR");
  const [language, setLanguage] = useState("EN");
  useEffect(() => {
    const saved = localStorage.getItem("emp-currency");
    if (saved === "MGA" || saved === "EUR") setCurrency(saved);
    const lang = localStorage.getItem("emp-language");
    if (lang) setLanguage(lang);
  }, []);
  const changeCurrency = (value: "MGA" | "EUR") => {
    setCurrency(value); localStorage.setItem("emp-currency", value);
  };
  const changeLanguage = (value: string) => {
    setLanguage(value); localStorage.setItem("emp-language", value);
  };
  return <header className="site-header">
    <Link href="/" className="brand"><span className="brand-mark">E</span><span>EDIT MARKET <b>PRO</b></span></Link>
    <nav className={open ? "main-nav nav-open" : "main-nav"}>
      <Link href="/marketplace" onClick={() => setOpen(false)}>Marketplace</Link>
      <a href="/#categories" onClick={() => setOpen(false)}>Categories</a>
      <a href="/#pricing" onClick={() => setOpen(false)}>Membership</a>
      <Link href="/dashboard" onClick={() => setOpen(false)}>My library</Link>
    </nav>
    <div className="header-actions">
      <label className="locale-select"><Globe2 size={14}/><select value={language} onChange={e => changeLanguage(e.target.value)} aria-label="Language"><option value="EN">EN</option><option value="FR">FR</option><option value="DE">DE</option><option value="ES">ES</option><option value="HI">HI</option></select></label>
      <select className="currency-select" value={currency} onChange={e => changeCurrency(e.target.value as "MGA" | "EUR")} aria-label="Currency"><option value="EUR">EUR €</option><option value="MGA">MGA Ar</option></select>
      <Link href="/marketplace" className="icon-button" aria-label="Search"><Search size={18}/></Link>
      <Link href="/login" className="icon-button" aria-label="Account"><UserRound size={18}/></Link>
      <Link href="/dashboard" className="icon-button bag-icon" aria-label="Library"><ShoppingBag size={18}/></Link>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
    </div>
  </header>;
}

export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-top">
    <Link href="/" className="brand"><span className="brand-mark">E</span><span>EDIT MARKET <b>PRO</b></span></Link>
    <p>Creative resources for people who make things move.</p>
    <div className="footer-links"><Link href="/marketplace">Explore</Link><Link href="/dashboard">My library</Link><Link href="/login">Account</Link><a href="mailto:editmarketpronew@gmail.com">Support</a></div>
  </div><div className="footer-bottom"><span>© {new Date().getFullYear()} Edit Market Pro. All rights reserved.</span><span>Made for creators, everywhere.</span></div></footer>;
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>;
}

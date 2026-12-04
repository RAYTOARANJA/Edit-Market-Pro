"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search, ShoppingBag, UserRound, Menu, X, Globe2, ChevronDown } from "lucide-react";

const catalogLinks = [
  ["Video templates", "After Effects"], ["Motion graphics", "Motion Graphics"],
  ["Footage", "Footage"], ["Music", "Music"], ["Sound effects", "Sound Effects"],
  ["Graphics & photos", "Graphics"], ["Plugins", "Plugins"], ["Bundles", "Bundles"]
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [currency, setCurrency] = useState<"MGA" | "EUR">("EUR");
  const [language, setLanguage] = useState("FR");
  useEffect(() => {
    const saved = localStorage.getItem("emp-currency");
    if (saved === "MGA" || saved === "EUR") setCurrency(saved);
    const lang = localStorage.getItem("emp-language");
    if (lang) setLanguage(lang);
  }, []);
  const changeCurrency = (value: "MGA" | "EUR") => {
    setCurrency(value);
    localStorage.setItem("emp-currency", value);
    window.dispatchEvent(new Event("emp-currency-change"));
  };
  const changeLanguage = (value: string) => {
    setLanguage(value); localStorage.setItem("emp-language", value);
  };
  return <header className="site-header">
    <Link href="/" className="brand" aria-label="Edit Market Pro home"><span className="brand-mark">E</span><span>EDIT MARKET <b>PRO</b></span></Link>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button>
    <nav className={open ? "main-nav nav-open" : "main-nav"}>
      <div className="nav-dropdown">
        <Link href="/marketplace" onClick={() => setOpen(false)}>Explore catalog <ChevronDown size={13}/></Link>
        <div className="nav-dropdown-panel">
          <div><small>EXPLORE BY ASSET</small>{catalogLinks.slice(0,4).map(([label,category])=><Link key={label} href={"/marketplace?category="+encodeURIComponent(category)} onClick={()=>setOpen(false)}>{label}</Link>)}</div>
          <div><small>MORE TO DISCOVER</small>{catalogLinks.slice(4).map(([label,category])=><Link key={label} href={"/marketplace?category="+encodeURIComponent(category)} onClick={()=>setOpen(false)}>{label}</Link>)}</div>
          <Link className="nav-feature" href="/marketplace" onClick={()=>setOpen(false)}><span>THE CREATIVE LIBRARY</span><b>Find everything for your next project.</b><em>Browse all assets ↗</em></Link>
        </div>
      </div>
      <Link href="/marketplace?sort=popular" onClick={() => setOpen(false)}>Trending</Link>
      <Link href="/pricing" onClick={() => setOpen(false)}>Membership</Link>
      <Link href="/dashboard" onClick={() => setOpen(false)}>My library</Link><Link href="/orders" onClick={() => setOpen(false)}>Orders</Link>
    </nav>
    <div className="header-actions">
      <label className="locale-select"><Globe2 size={14}/><select value={language} onChange={e => changeLanguage(e.target.value)} aria-label="Language"><option value="EN">EN</option><option value="FR">FR</option><option value="DE">DE</option><option value="ES">ES</option><option value="HI">HI</option></select></label>
      <select className="currency-select" value={currency} onChange={e => changeCurrency(e.target.value as "MGA" | "EUR")} aria-label="Currency"><option value="EUR">EUR €</option><option value="MGA">MGA Ar</option></select>
      <Link href="/marketplace" className="icon-button" aria-label="Search"><Search size={18}/></Link>
      <Link href="/login" className="icon-button" aria-label="Account"><UserRound size={18}/></Link>
      <Link href="/dashboard" className="icon-button bag-icon" aria-label="Library"><ShoppingBag size={18}/></Link>
    </div>
  </header>;
}

export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-top">
    <Link href="/" className="brand"><span className="brand-mark">E</span><span>EDIT MARKET <b>PRO</b></span></Link>
    <p>Everything you need to make your next creative project.</p>
    <div className="footer-links"><Link href="/marketplace">Explore catalog</Link><Link href="/pricing">Membership</Link><Link href="/about">About</Link><Link href="/faq">Help center</Link><Link href="/contact">Contact</Link><Link href="/dashboard">My library</Link><Link href="/orders">Orders</Link></div><div className="footer-links"><Link href="/license">License</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/privacy">Privacy</Link><Link href="/legal/cookies">Cookies</Link><Link href="/legal/refunds">Refunds</Link><a href="mailto:editmarketpronew@gmail.com">Support email</a></div>
  </div><div className="footer-bottom"><span>© {new Date().getFullYear()} Edit Market Pro. All rights reserved.</span><span>Made for creators, everywhere.</span></div></footer>;
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>;
}

"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Heart, Settings, ShoppingBag, ArrowUpRight } from "lucide-react";
import { products } from "@/lib/catalog";
import ProductCard from "@/components/product-card";

export default function Dashboard(){
 const [library,setLibrary]=useState<string[]>([]);
 const [wishlist,setWishlist]=useState<string[]>([]);
 useEffect(()=>{setLibrary(JSON.parse(localStorage.getItem("emp-library")||"[]"));setWishlist(JSON.parse(localStorage.getItem("emp-wishlist")||"[]"));},[]);
 const saved=products.filter(p=>wishlist.includes(p.slug));
 const owned=products.filter(p=>library.includes(p.slug));
 return <div className="dashboard-wrap"><div className="dashboard-grid"><aside className="dashboard-nav"><Link className="active" href="/dashboard"><BookOpen size={15}/> Overview</Link><Link href="/dashboard"><ShoppingBag size={15}/> My library</Link><Link href="/dashboard"><Heart size={15}/> Wishlist</Link><Link href="/login"><Settings size={15}/> Account settings</Link></aside><section className="dashboard-main"><span className="eyebrow">YOUR ACCOUNT</span><h1>Your creative library.</h1><p className="muted">Keep your resources, favorites and account activity together.</p><div className="stat-grid"><div className="stat-card"><small>Library assets</small><strong>{library.length}</strong></div><div className="stat-card"><small>Saved favorites</small><strong>{wishlist.length}</strong></div><div className="stat-card"><small>Account status</small><strong style={{fontSize:17}}>Preview</strong></div></div><div className="section-head"><div><h2 style={{fontSize:22}}>My library</h2><p>Your added resources appear here.</p></div><Link href="/marketplace" className="text-link">Explore assets <ArrowUpRight size={14}/></Link></div>{owned.length?<div className="page-grid">{owned.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="notice">Your library is empty. Explore the marketplace and add resources to keep them here. <Link href="/marketplace" style={{textDecoration:"underline"}}>Browse assets</Link>.</div>}<div className="section-head" style={{marginTop:45}}><div><h2 style={{fontSize:22}}>Wishlist</h2><p>Assets you have saved for later.</p></div></div>{saved.length?<div className="page-grid">{saved.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<p className="muted">No favorites saved yet.</p>}</section></div></div>;
}
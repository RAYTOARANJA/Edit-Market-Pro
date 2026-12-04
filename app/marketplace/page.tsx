"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { categories, products, software } from "@/lib/catalog";
import ProductCard from "@/components/product-card";
import { PageIntro } from "@/components/site-shell";

export default function Marketplace() {
  const [category,setCategory] = useState("All assets");
  const [app,setApp] = useState("All software");
  const [query,setQuery] = useState("");
  const [sort,setSort] = useState("featured");
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get("category");
    if (selected) setCategory(selected);
  }, []);
  const filtered = useMemo(() => {
    let list = products.filter(p => (category==="All assets" || p.category===category || p.software===category) && (app==="All software" || p.software===app) && (p.title+" "+p.category+" "+p.software).toLowerCase().includes(query.toLowerCase()));
    if(sort==="price-low") list=[...list].sort((a,b)=>a.priceEUR-b.priceEUR);
    if(sort==="price-high") list=[...list].sort((a,b)=>b.priceEUR-a.priceEUR);
    if(sort==="rating") list=[...list].sort((a,b)=>b.rating-a.rating);
    return list;
  },[category,app,query,sort]);
  return <>
    <PageIntro eyebrow="THE MARKETPLACE" title="Find your next creative edge." description="Explore professional templates, motion graphics, footage, audio and resources made to fit your workflow."/>
    <div className="market-layout">
      <aside className="filters"><h3>Categories</h3><div className="filter-list">{["All assets",...categories].map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>)}</div><h3>Software</h3><div className="filter-list">{software.map(s=><button key={s} className={app===s?"active":""} onClick={()=>setApp(s)}>{s}</button>)}</div></aside>
      <section><div className="market-toolbar"><div className="search-box" style={{flex:1}}><Search size={17}/><input placeholder="Search templates, titles, transitions..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort products"><option value="featured">Featured</option><option value="rating">Top rated</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div>
        <div className="market-toolbar"><span>{filtered.length} creative resources</span><span><SlidersHorizontal size={13} style={{display:"inline",marginRight:5}}/>{category}</span></div>
        {filtered.length ? <div className="page-grid">{filtered.map(p=><ProductCard key={p.id} product={p}/>)}</div> : <div className="empty-state"><h3>No matching assets yet</h3><p>Try another keyword or category.</p><button className="btn btn-secondary" onClick={()=>{setQuery("");setCategory("All assets");setApp("All software")}}>Clear filters</button></div>}
      </section>
    </div>
  </>;
}
"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/catalog";
import { software } from "@/lib/catalog";
import ProductCard from "@/components/product-card";
import MediaPlayer from "@/components/media-player";
import { PageIntro } from "@/components/site-shell";

export default function Marketplace() {
  const [products,setProducts] = useState<Product[]>([]);
  const [categories,setCategories] = useState<string[]>([]);
  const [category,setCategory] = useState("All assets");
  const [app,setApp] = useState("All software");
  const [query,setQuery] = useState("");
  const [sort,setSort] = useState("featured");
  const [filtersOpen,setFiltersOpen] = useState(false);
  const [siteMedia,setSiteMedia] = useState<any>({});
  const [categorySlugMap,setCategorySlugMap] = useState<Record<string,string>>({});
  useEffect(() => {
    const supabase = createClient();
    const params = new URLSearchParams(window.location.search);
    const selected = params.get("category");
    const search = params.get("search");
    if (selected) setCategory(selected);
    if (search) setQuery(search);
    Promise.all([
      supabase.from("site_settings").select("value").eq("key","storefront").maybeSingle(),
      supabase.from("categories").select("name,slug").eq("is_active", true).order("sort_order"),
      supabase.from("products").select("id,slug,title,description,software,price_mga,price_eur,old_price_eur,formats,compatibility,thumbnail_url,preview_image_url,preview_video_url,downloads,rating,is_featured,categories(name,software)").eq("status", "published").order("created_at", { ascending: false })
    ]).then(([settingsResult, categoryResult, productResult]) => {
      if (settingsResult.data?.value) setSiteMedia(settingsResult.data.value);
      if (categoryResult.data) { setCategories(categoryResult.data.map((row: any) => row.name)); setCategorySlugMap(Object.fromEntries(categoryResult.data.map((row:any)=>[row.name,row.slug]))); }
      if (productResult.data) setProducts(productResult.data.map((row: any) => {
        const categoryRow = Array.isArray(row.categories) ? row.categories[0] : row.categories;
        return {
          id: row.id, slug: row.slug, title: row.title,
          category: categoryRow?.name || "Uncategorized",
          software: row.software || categoryRow?.software || "Universal",
          description: row.description || "",
          priceMGA: Number(row.price_mga || 0), priceEUR: Number(row.price_eur || 0),
          oldPriceEUR: row.old_price_eur == null ? undefined : Number(row.old_price_eur),
          format: (row.formats || []).join(" · ") || "Digital file",
          version: (row.compatibility || []).join(", ") || "See product details",
          image: row.thumbnail_url || row.preview_image_url || "",
          preview: row.preview_video_url || "",
          downloads: Number(row.downloads || 0), rating: Number(row.rating || 0),
          featured: Boolean(row.is_featured)
        };
      }));
    }).catch((error) => {
      console.error("Unable to load marketplace catalog:", error);
    });
  }, []);
  const filtered = useMemo(() => {
    let list = products.filter(p => (category==="All assets" || p.category===category || p.software===category) && (app==="All software" || p.software===app) && (p.title+" "+p.category+" "+p.software+" "+p.description).toLowerCase().includes(query.toLowerCase()));
    if(sort==="price-low") list=[...list].sort((a,b)=>a.priceEUR-b.priceEUR);
    if(sort==="price-high") list=[...list].sort((a,b)=>b.priceEUR-a.priceEUR);
    if(sort==="rating") list=[...list].sort((a,b)=>b.rating-a.rating);
    return list;
  },[products,category,app,query,sort]);
  const clear = () => {setQuery("");setCategory("All assets");setApp("All software");};
  const activeCategoryMedia = siteMedia.categoryMedia?.[categorySlugMap[category]] || {};
  return <>
    <PageIntro eyebrow="THE EDIT MARKET PRO CATALOG" title="Find your creative edge." description="Explore a curated library of professional templates, motion graphics, footage, audio and tools. Search by asset, category or editing software."/>
    {(activeCategoryMedia.imageUrl||activeCategoryMedia.videoUrl||siteMedia.marketplaceBannerUrl||siteMedia.categoryBannerUrl||siteMedia.categoryVideoUrl) && <div className="site-media-preview" style={(activeCategoryMedia.imageUrl||siteMedia.marketplaceBannerUrl||siteMedia.categoryBannerUrl)?{backgroundImage:"linear-gradient(90deg,rgba(9,9,13,.5),rgba(9,9,13,.2)),url("+(activeCategoryMedia.imageUrl||siteMedia.marketplaceBannerUrl||siteMedia.categoryBannerUrl)+")",backgroundSize:"cover",backgroundPosition:"center",minHeight:180}:undefined}>{(activeCategoryMedia.videoUrl||siteMedia.categoryVideoUrl)&&<MediaPlayer url={activeCategoryMedia.videoUrl||siteMedia.categoryVideoUrl} title={category+" preview"}/>}</div>}
    <div className="catalog-search-wrap"><div className="search-box catalog-search"><Search size={19}/><input placeholder="Search the creative library..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><X size={16}/></button>}</div><button className="filter-toggle" onClick={()=>setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={15}/> Filters</button></div>
    <div className="catalog-tabs">{["All assets","After Effects","Premiere Pro","DaVinci Resolve","Footage","Music","Sound Effects","Bundles"].map(x=><button key={x} className={category===x?"active":""} onClick={()=>setCategory(x)}>{x}</button>)}</div>
    <div className="market-layout market-layout-new">
      <aside className={"filters "+(filtersOpen?"filters-open":"")}><div className="filter-heading"><h3>Filter by category</h3><button onClick={clear}>Clear all</button></div><div className="filter-list">{["All assets",...categories].map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>)}</div><h3>Editing software</h3><div className="filter-list">{software.map(s=><button key={s} className={app===s?"active":""} onClick={()=>setApp(s)}>{s}</button>)}</div></aside>
      <section className="catalog-results"><div className="market-toolbar"><div><b>{category==="All assets"?"Explore all assets":category}</b><span>{filtered.length} results</span></div><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort products"><option value="featured">Recommended</option><option value="rating">Top rated</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div>
        {filtered.length ? <div className="page-grid">{filtered.map(p=><ProductCard key={p.id} product={p}/>)}</div> : <div className="empty-state"><h3>No matching assets yet</h3><p>Try another keyword or category.</p><button className="btn btn-secondary" onClick={clear}>Clear filters</button></div>}
      </section>
    </div>
  </>;
}

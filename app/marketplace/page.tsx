"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/catalog";
import { software } from "@/lib/catalog";
import ProductCard from "@/components/product-card";
import { PageIntro } from "@/components/site-shell";

const PAGE_SIZE=12;
const selectFields="id,slug,title,description,software,price_mga,price_eur,old_price_eur,formats,compatibility,thumbnail_url,preview_image_url,preview_video_url,downloads,rating,is_featured,categories(name,software)";

export default function Marketplace() {
  const [products,setProducts]=useState<Product[]>([]);
  const [categories,setCategories]=useState<string[]>([]);
  const [category,setCategory]=useState("All assets");
  const [app,setApp]=useState("All software");
  const [query,setQuery]=useState("");
  const [sort,setSort]=useState("featured");
  const [page,setPage]=useState(1);
  const [total,setTotal]=useState(0);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    if(params.get("category"))setCategory(params.get("category")!);
    if(params.get("search"))setQuery(params.get("search")!);
    const supabase=createClient();
    supabase.from("categories").select("name").eq("is_active",true).order("sort_order").then(({data,error:categoryError})=>{
      if(categoryError)setError("Impossible de charger les catégories.");
      else setCategories((data||[]).map(row=>row.name));
    });
  },[]);
  useEffect(()=>{
    let cancelled=false;
    async function load(){
      setLoading(true);setError("");
      const supabase=createClient();
      let request=supabase.from("products").select(selectFields,{count:"exact"}).eq("status","published");
      if(category!=="All assets"){
        if(software.includes(category))request=request.eq("software",category);
        else request=request.eq("categories.name",category);
      }
      if(app!=="All software")request=request.eq("software",app);
      if(query.trim()){
        const safe=query.trim().replace(/[,%()]/g," ").slice(0,80);
        request=request.or("title.ilike.%"+safe+"%,description.ilike.%"+safe+"%,software.ilike.%"+safe+"%");
      }
      if(sort==="price-low")request=request.order("price_eur",{ascending:true});
      else if(sort==="price-high")request=request.order("price_eur",{ascending:false});
      else if(sort==="rating")request=request.order("rating",{ascending:false});
      else request=request.order("is_featured",{ascending:false}).order("created_at",{ascending:false});
      const {data,count,error:queryError}=await request.range((page-1)*PAGE_SIZE,page*PAGE_SIZE-1);
      if(cancelled)return;
      if(queryError){setError("Impossible de charger les produits. Réessaie dans un instant.");setProducts([]);setTotal(0);}
      else {
        setProducts((data||[]).map((row:any)=>{
          const cat=Array.isArray(row.categories)?row.categories[0]:row.categories;
          return {id:row.id,slug:row.slug,title:row.title,category:cat?.name||"Uncategorized",software:row.software||cat?.software||"Universal",description:row.description||"",priceMGA:Number(row.price_mga||0),priceEUR:Number(row.price_eur||0),oldPriceEUR:row.old_price_eur==null?undefined:Number(row.old_price_eur),format:(row.formats||[]).join(" · ")||"Digital file",version:(row.compatibility||[]).join(", ")||"See product details",image:row.thumbnail_url||row.preview_image_url||"",preview:row.preview_video_url||"",downloads:Number(row.downloads||0),rating:Number(row.rating||0),featured:Boolean(row.is_featured)};
        }));
        setTotal(count||0);
      }
      setLoading(false);
    }
    load().catch(()=>{if(!cancelled){setError("Une erreur inattendue a empêché le chargement.");setLoading(false);}});
    return ()=>{cancelled=true;};
  },[category,app,query,sort,page]);
  const pageCount=Math.max(1,Math.ceil(total/PAGE_SIZE));
  const clear=()=>{setQuery("");setCategory("All assets");setApp("All software");setPage(1);};
  const filtered=useMemo(()=>products,[products]);
  return <>
    <PageIntro eyebrow="THE EDIT MARKET PRO CATALOG" title="Find your creative edge." description="Explore a curated library of professional templates, motion graphics, footage, audio and tools. Search by asset, category or editing software."/>
    <div className="catalog-search-wrap"><div className="search-box catalog-search"><Search size={19}/><input placeholder="Search the creative library..." value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/>{query&&<button onClick={()=>{setQuery("");setPage(1);}} aria-label="Clear search"><X size={16}/></button>}</div><button className="filter-toggle" onClick={()=>setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={15}/> Filters</button></div>
    <div className="catalog-tabs">{["All assets","After Effects","Premiere Pro","DaVinci Resolve","Footage","Music","Sound Effects","Bundles"].map(x=><button key={x} className={category===x?"active":""} onClick={()=>{setCategory(x);setPage(1);}}>{x}</button>)}</div>
    <div className="market-layout market-layout-new">
      <aside className={"filters "+(filtersOpen?"filters-open":"")}><div className="filter-heading"><h3>Filter by category</h3><button onClick={clear}>Clear all</button></div><div className="filter-list">{["All assets",...categories].map(c=><button key={c} className={category===c?"active":""} onClick={()=>{setCategory(c);setPage(1);}}>{c}</button>)}</div><h3>Editing software</h3><div className="filter-list">{software.map(s=><button key={s} className={app===s?"active":""} onClick={()=>{setApp(s);setPage(1);}}>{s}</button>)}</div></aside>
      <section className="catalog-results"><div className="market-toolbar"><div><b>{category==="All assets"?"Explore all assets":category}</b><span>{total} results</span></div><select value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}} aria-label="Sort products"><option value="featured">Recommended</option><option value="rating">Top rated</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div>
        {error&&<div className="notice" role="alert">{error}</div>}
        {loading?<div className="notice" role="status">Chargement des produits…</div>:filtered.length?<><div className="page-grid">{filtered.map(p=><ProductCard key={p.id} product={p}/>)}</div><nav aria-label="Pagination" style={{display:"flex",justifyContent:"center",alignItems:"center",gap:14,marginTop:28}}><button className="btn btn-secondary" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Précédent</button><span style={{color:"#aaa4b0",fontSize:12}}>Page {page} / {pageCount}</span><button className="btn btn-secondary" disabled={page>=pageCount||loading} onClick={()=>setPage(p=>p+1)}>Suivant</button></nav></>:!error?<div className="empty-state"><h3>Aucun résultat</h3><p>Essaie un autre mot-clé ou une autre catégorie.</p><button className="btn btn-secondary" onClick={clear}>Effacer les filtres</button></div>:null}
      </section>
    </div>
  </>;
}

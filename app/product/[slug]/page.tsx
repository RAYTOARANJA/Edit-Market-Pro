import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, Star, Check } from "lucide-react";
import { getPublishedProducts } from "@/lib/catalog-db";
import AddToLibrary from "@/components/product-actions";
import ProductPrice from "@/components/product-price";
import ProductCard from "@/components/product-card";

export const dynamic = "force-dynamic";
export default async function ProductPage({params}:{params:{slug:string}}) {
  const allProducts=await getPublishedProducts();
  const product=allProducts.find(p=>p.slug===params.slug);
  if(!product) notFound();
  const related=allProducts.filter(p=>p.slug!==product.slug && (p.category===product.category || p.software===product.software)).slice(0,4);
  return <>
    <div className="product-detail product-detail-artlist">
      <div className="product-visual-column">
        <Link href="/marketplace" className="text-link"><ArrowLeft size={14}/> Back to catalog</Link>
        <div className="product-preview-frame">{product.preview ? <video src={product.preview} controls playsInline preload="metadata" className="detail-image"/> : product.image ? <img src={product.image} alt={product.title} className="detail-image"/> : <div className="detail-image"/>}<span className="preview-caption">PRODUCT PREVIEW</span></div>
        <div className="detail-specs detail-specs-visual"><div className="spec"><small>SOFTWARE</small><b>{product.software}</b></div><div className="spec"><small>FILE FORMAT</small><b>{product.format}</b></div></div>
      </div>
      <div className="detail-copy detail-copy-artlist">
        <span className="eyebrow">{product.category} / DIGITAL ASSET</span>
        <h1>{product.title}</h1>
        <div className="rating"><Star size={14} fill="currentColor"/> {product.rating.toFixed(1)} <span style={{color:"#817c88"}}> · {product.downloads.toLocaleString()} downloads</span></div>
        <p>{product.description}</p>
        <ProductPrice priceMGA={product.priceMGA} priceEUR={product.priceEUR}/>
        {product.oldPriceEUR && <span className="product-old-price">Regular price reference: €{product.oldPriceEUR}</span>}
        <div className="product-detail-points"><span><Check size={14}/> Digital product</span><span><Check size={14}/> Product information included</span><span><Check size={14}/> Added to your library after purchase verification</span></div>
        <div className="detail-specs"><div className="spec"><small>COMPATIBILITY</small><b>{product.version}</b></div><div className="spec"><small>FILE FORMAT</small><b>{product.format}</b></div><div className="spec"><small>DELIVERY</small><b>Digital download</b></div><div className="spec"><small>LICENSE</small><b>See product terms</b></div></div>
        <AddToLibrary slug={product.slug}/>
        <p className="detail-security"><ShieldCheck size={13}/> Secure order verification and download access will be connected during the payment setup phase.</p>
      </div>
    </div>
    {related.length>0&&<section className="section related-section"><div className="section-head"><div><span className="eyebrow">KEEP EXPLORING</span><h2>More for your workflow.</h2></div><Link href="/marketplace" className="text-link">Browse all assets <ArrowRight size={15}/></Link></div><div className="product-grid">{related.map(p=><ProductCard key={p.id} product={p}/>)}</div></section>}
  </>;
}

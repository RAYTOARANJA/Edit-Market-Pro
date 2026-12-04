import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Download, ShieldCheck, Star } from "lucide-react";
import { products, formatPrice } from "@/lib/catalog";
import AddToLibrary from "@/components/product-actions";

export function generateStaticParams(){ return products.map(p=>({slug:p.slug})); }
export default function ProductPage({params}:{params:{slug:string}}) {
  const product=products.find(p=>p.slug===params.slug);
  if(!product) notFound();
  return <div className="product-detail">
    <div><Link href="/marketplace" className="text-link"><ArrowLeft size={14}/> Back to marketplace</Link><img src={product.image} alt={product.title} className="detail-image" style={{marginTop:20}}/><div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}><span className="spec"><small>SOFTWARE</small><b>{product.software}</b></span><span className="spec"><small>FORMAT</small><b>{product.format}</b></span></div></div>
    <div className="detail-copy"><span className="eyebrow">{product.category} / DIGITAL ASSET</span><h1>{product.title}</h1><div className="rating"><Star size={14} fill="currentColor"/> {product.rating.toFixed(1)} <span style={{color:"#817c88"}}> · {product.downloads.toLocaleString()} downloads</span></div><p>{product.description}</p><div className="detail-price">{formatPrice(product.priceEUR,"EUR")} <span style={{fontSize:12,color:"#888",fontWeight:400}}> / international reference</span></div><div className="notice">The Madagascar and international prices are independently configurable. Final localized pricing will be displayed at checkout.</div><div className="detail-specs"><div className="spec"><small>COMPATIBILITY</small><b>{product.version}</b></div><div className="spec"><small>FILE FORMAT</small><b>{product.format}</b></div><div className="spec"><small>DELIVERY</small><b>Digital download</b></div><div className="spec"><small>LICENSE</small><b>See product terms</b></div></div><AddToLibrary slug={product.slug}/><p style={{fontSize:10,marginTop:22}}><ShieldCheck size={13} style={{display:"inline",marginRight:6}}/> Secure order verification and download access will be connected during the payment setup phase.</p></div>
  </div>;
}
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, Star, Check, Play, Sparkles } from "lucide-react";
import { getPublishedProducts } from "@/lib/catalog-db";
import AddToLibrary from "@/components/product-actions";
import ProductPrice from "@/components/product-price";
import ProductCard from "@/components/product-card";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const allProducts = await getPublishedProducts();
  const product = allProducts.find((item) => item.slug === slug);
  if (!product) notFound();

  const related = allProducts
    .filter((item) => item.slug !== product.slug && (item.category === product.category || item.software === product.software))
    .slice(0, 4);

  return <>
    <section className="product-experience">
      <div className="product-experience-media" aria-hidden="true">
        {product.preview ? (
          <video className="product-experience-video" src={product.preview} autoPlay muted loop playsInline preload="metadata" />
        ) : product.image ? (
          <img className="product-experience-video" src={product.image} alt="" />
        ) : <div className="product-experience-placeholder" />}
        <div className="product-experience-shade" />
      </div>
      <div className="product-experience-top">
        <Link href="/marketplace" className="product-back-link"><ArrowLeft size={15}/> Back to marketplace</Link>
        <span className="product-experience-mark"><Sparkles size={13}/> EDIT MARKET PRO / PRODUCT PREVIEW</span>
      </div>
      <div className="product-experience-content">
        <div className="product-experience-name">
          <span className="eyebrow">{product.software} · {product.category}</span>
          <h1>{product.title}</h1>
          <div className="product-experience-rating"><Star size={14} fill="currentColor"/> {product.rating.toFixed(1)} <span>· {product.downloads.toLocaleString()} downloads</span></div>
        </div>
        <aside className="product-glass-panel">
          <span className="eyebrow">PRODUCT OVERVIEW</span>
          <h2>{product.title}</h2>
          <p>{product.description || "A creative resource designed to bring your next project to life."}</p>
          <div className="product-panel-specs">
            <div><small>SOFTWARE</small><strong>{product.software}</strong></div>
            <div><small>FORMAT</small><strong>{product.format}</strong></div>
            <div><small>COMPATIBILITY</small><strong>{product.version}</strong></div>
            <div><small>DELIVERY</small><strong>Digital download</strong></div>
          </div>
          <div className="product-panel-price"><ProductPrice priceMGA={product.priceMGA} priceEUR={product.priceEUR}/></div>
          {product.oldPriceEUR && <span className="product-old-price">Regular price reference: €{product.oldPriceEUR}</span>}
          <AddToLibrary slug={product.slug}/>
          <div className="product-panel-trust"><ShieldCheck size={14}/> Secure delivery after payment confirmation</div>
        </aside>
      </div>
      <div className="product-experience-bottom">
        <span>01 / DIGITAL CREATIVE ASSET</span>
        <span>{product.format}</span>
        <span>{product.preview ? <><Play size={12}/> VIDEO PREVIEW</> : "IMAGE PREVIEW"}</span>
      </div>
    </section>
    <section className="product-details-strip">
      <div><span className="eyebrow">MADE FOR YOUR WORKFLOW</span><h2>Everything you need. Nothing you don't.</h2></div>
      <div className="product-detail-benefits"><span><Check size={15}/> Digital product</span><span><Check size={15}/> Product information included</span><span><Check size={15}/> Secure download access</span></div>
    </section>
    {related.length > 0 && <section className="section related-section"><div className="section-head"><div><span className="eyebrow">KEEP EXPLORING</span><h2>More for your workflow.</h2></div><Link href="/marketplace" className="text-link">Browse all assets <ArrowRight size={15}/></Link></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item}/>)}</div></section>}
  </>;
}

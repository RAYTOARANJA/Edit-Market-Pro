import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { getPublishedProducts } from "@/lib/catalog-db";
import ProductCard from "@/components/product-card";

export const dynamic = "force-dynamic";

const softwareNames: Record<string, string> = {
  "after-effects": "After Effects",
  "premiere-pro": "Premiere Pro",
  "davinci-resolve": "DaVinci Resolve",
  "final-cut-pro": "Final Cut Pro",
  "sony-vegas": "Sony Vegas",
};
const tagGroups: Record<string, string[]> = {
  "after-effects": ["Transitions", "LUTs", "Broadcast", "Openers", "Intros", "Outros", "Titles", "Lower Thirds", "Slideshow", "Logo Reveal"],
  "premiere-pro": ["Transitions", "LUTs", "Titles", "Presets", "Motion Graphics", "Slideshow", "Openers", "Sound Effects"],
  "davinci-resolve": ["Transitions", "LUTs", "PowerGrades", "Titles", "Effects", "Fusion Templates", "Sound Effects"],
  "final-cut-pro": ["Transitions", "Titles", "Effects", "Generators", "Lower Thirds", "Slideshow"],
  "sony-vegas": ["Transitions", "Presets", "Titles", "Intros", "Outros", "Effects"],
};
const normalize = (value: string) => decodeURIComponent(value).toLowerCase().replace(/-/g, " ").trim();

export default async function SoftwareTagPage({ params }: { params: Promise<{ software: string; tag: string }> }) {
  const { software, tag } = await params;
  const softwareName = softwareNames[software];
  const tags = tagGroups[software] || [];
  const tagName = tags.find((item) => normalize(item) === normalize(tag));
  if (!softwareName || !tagName) notFound();

  const allProducts = await getPublishedProducts();
  const softwareProducts = allProducts.filter((product) => product.software.toLowerCase() === softwareName.toLowerCase());
  const matching = softwareProducts.filter((product) => {
    const haystack = [product.title, product.category, product.description].join(" ").toLowerCase();
    return haystack.includes(tagName.toLowerCase());
  });
  const visibleProducts = matching.length ? matching : softwareProducts;

  return <main className="taxonomy-page taxonomy-tag-page">
    <header className="taxonomy-hero taxonomy-hero-compact">
      <Link className="taxonomy-back" href={`/category/${software}`}><ArrowLeft size={14}/> {softwareName}</Link>
      <p className="taxonomy-overline">CREATIVE COLLECTION / {softwareName.toUpperCase()}</p>
      <h1>{tagName}</h1>
      <p>Explore {tagName.toLowerCase()} resources selected for {softwareName}.</p>
      <div className="taxonomy-count">{matching.length} MATCHING {matching.length === 1 ? "ASSET" : "ASSETS"}</div>
    </header>
    <section className="taxonomy-content">
      <div className="taxonomy-heading"><div><span className="eyebrow">THE COLLECTION</span><h2>{tagName} for {softwareName}.</h2></div><span><SlidersHorizontal size={14}/> CURATED ASSETS</span></div>
      <nav className="taxonomy-filter-pills" aria-label="Other tags">{tags.map((item) => <Link className={item === tagName ? "active" : ""} href={`/category/${software}/${encodeURIComponent(item.toLowerCase().replace(/\s+/g, "-"))}`} key={item}>{item}</Link>)}</nav>
      {visibleProducts.length ? <div className="product-grid taxonomy-product-grid">{visibleProducts.map((item) => <ProductCard key={item.id} product={item}/>)}</div> : <div className="taxonomy-empty"><span className="eyebrow">NEW COLLECTION</span><h2>Fresh resources are on the way.</h2><p>There are no published products in this collection yet. Explore the other tags or browse the full marketplace.</p><Link className="btn btn-primary" href="/marketplace">Explore marketplace <ArrowUpRight size={15}/></Link></div>}
    </section>
  </main>;
}

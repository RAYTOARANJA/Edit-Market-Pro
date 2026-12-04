import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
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

export default async function SoftwareCategoryPage({ params }: { params: Promise<{ software: string }> }) {
  const { software } = await params;
  const name = softwareNames[software] || software.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  const tags = tagGroups[software] || ["Transitions", "Titles", "Effects", "Presets", "Templates", "Bundles"];
  const products = await getPublishedProducts();
  const matching = products.filter((product) => product.software.toLowerCase() === name.toLowerCase());
  return <main className="taxonomy-page">
    <header className="taxonomy-hero">
      <span className="eyebrow"><Layers3 size={13}/> CREATIVE SOFTWARE LIBRARY</span>
      <p className="taxonomy-overline">EXPLORE YOUR WORKFLOW</p>
      <h1>{name}</h1>
      <p>Discover carefully organized creative resources, made to fit the way you edit.</p>
      <div className="taxonomy-count">{matching.length} {matching.length === 1 ? "ASSET" : "ASSETS"} AVAILABLE</div>
    </header>
    <section className="taxonomy-content">
      <div className="taxonomy-heading"><div><span className="eyebrow">BROWSE BY TAG</span><h2>Find exactly what you need.</h2></div><span>SELECT A COLLECTION <ArrowUpRight size={14}/></span></div>
      <div className="taxonomy-tags">{tags.map((tag, index) => <Link href={`/category/${software}/${encodeURIComponent(tag.toLowerCase().replace(/\s+/g, "-"))}`} key={tag}><small>{String(index + 1).padStart(2, "0")} / COLLECTION</small><strong>{tag}</strong><ArrowUpRight size={16}/></Link>)}</div>
    </section>
    {matching.length > 0 && <section className="section taxonomy-products"><div className="section-head"><div><span className="eyebrow">LATEST RESOURCES</span><h2>Recently added to {name}.</h2></div></div><div className="product-grid">{matching.slice(0, 8).map((item) => <ProductCard key={item.id} product={item}/>)}</div></section>}
  </main>;
}

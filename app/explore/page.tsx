import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search, Sparkles } from "lucide-react";
import { getActiveCategoryNames, getPublishedProducts } from "@/lib/catalog-db";
import ProductCard from "@/components/product-card";
import ExploreSoftwareCarousel from "@/components/explore-software-carousel";

export const dynamic = "force-dynamic";

const popularTags = ["Cinematic titles", "Transitions", "LUTs", "Logo reveal", "Sound effects", "Social media"];

export default async function ExplorePage() {
  const [categories, products] = await Promise.all([getActiveCategoryNames(), getPublishedProducts()]);
  const featured = products.filter((product) => product.featured).slice(0, 8);
  return <main className="explore-page">
    <section className="explore-hero">
      <div className="explore-hero-image" aria-hidden="true"/>
      <div className="explore-hero-grain" aria-hidden="true"/>
      <div className="explore-hero-inner">
        <span className="explore-kicker"><Sparkles size={13}/> THE CREATIVE WORLD, IN ONE PLACE</span>
        <div className="explore-brand-lockup"><span className="explore-brand-mark">E</span><h1>EDIT MARKET <b>PRO</b></h1></div>
        <p className="explore-hero-copy">Everything you need to bring your next creative idea to life.</p>
        <ExploreSoftwareCarousel/>
        <form className="explore-search" action="/marketplace">
          <Search size={20}/><input name="search" placeholder="Search templates, transitions, footage, sound..." aria-label="Search creative assets"/>
          <select name="category" aria-label="Category"><option value="">All categories</option>{categories.map((category)=><option key={category} value={category}>{category}</option>)}</select>
          <button type="submit" aria-label="Search"><ArrowRight size={19}/></button>
        </form>
        <div className="explore-tags"><span>POPULAR SEARCHES</span>{popularTags.map((tag)=><Link key={tag} href={"/marketplace?search="+encodeURIComponent(tag)}>{tag}</Link>)}</div>
      </div>
      <div className="explore-hero-caption"><span>01 — DISCOVER YOUR NEXT IDEA</span><span>EDIT MARKET PRO / CREATIVE LIBRARY</span></div>
    </section>

    <section className="section explore-popular">
      <div className="section-head"><div><span className="eyebrow">CREATOR FAVORITES</span><h2>Popular right now.</h2><p>Explore standout assets selected from the Edit Market Pro library.</p></div><Link href="/marketplace?sort=popular" className="text-link">View all products <ArrowUpRight size={15}/></Link></div>
      {featured.length ? <div className="product-grid">{featured.map((product)=><ProductCard key={product.id} product={product}/>)}</div> : <div className="explore-empty"><span>NEW CREATIVE FINDS</span><h3>Your next favorite starts here.</h3><p>Browse the full catalog to discover available templates, footage and creative resources.</p><Link className="btn btn-primary" href="/marketplace">Explore marketplace <ArrowRight size={15}/></Link></div>}
    </section>

    <section className="section explore-categories">
      <div className="section-head"><div><span className="eyebrow">BROWSE YOUR WAY</span><h2>Explore by category.</h2><p>Jump straight into the type of resource your project needs.</p></div><Link href="/marketplace" className="text-link">All categories <ArrowUpRight size={15}/></Link></div>
      <div className="explore-category-grid">{categories.slice(0,12).map((category,index)=><Link href={"/marketplace?category="+encodeURIComponent(category)} key={category}><small>{String(index+1).padStart(2,"0")}</small><strong>{category}</strong><ArrowUpRight size={16}/></Link>)}</div>
    </section>
    <section className="explore-bottom-cta"><div><span className="eyebrow">READY WHEN YOU ARE</span><h2>Make something unforgettable.</h2><p>Find the right assets and get back to creating.</p></div><Link className="btn btn-primary" href="/marketplace">Browse the marketplace <ArrowRight size={15}/></Link></section>
  </main>;
}

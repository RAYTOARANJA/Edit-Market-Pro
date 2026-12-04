import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Play, ChevronRight, Search } from "lucide-react";
import { getActiveCategories, getPublishedProducts, getHomePlans, getStorefrontSettings } from "@/lib/catalog-db";
import ProductCard from "@/components/product-card";
import MediaPlayer from "@/components/media-player";

const collections = [
  {title:"Make every frame count",tag:"VIDEO TEMPLATES",image:"https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1100&q=85",category:"After Effects"},
  {title:"Find your next visual",tag:"STOCK FOOTAGE",image:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1100&q=85",category:"Footage"},
  {title:"Sound that sets the scene",tag:"AUDIO & SFX",image:"https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1100&q=85",category:"Sound Effects"}
];

export const dynamic = "force-dynamic";

export default async function Home() {
  const [categories, products, plans, settings] = await Promise.all([getActiveCategories(), getPublishedProducts(), getHomePlans(), getStorefrontSettings()]);
  return <>
    <section className="hero hero-artlist">
      {settings.heroVideoUrl && <MediaPlayer url={settings.heroVideoUrl} title="Accueil — vidéo d'arrière-plan" className="hero-background-media" controls={false} autoPlay muted loop />}
      <div className="hero-backdrop" aria-hidden="true" style={settings.heroImageUrl?{backgroundImage:"linear-gradient(90deg,rgba(9,9,13,.86),rgba(9,9,13,.35)),url("+settings.heroImageUrl+")",backgroundSize:"cover",backgroundPosition:"center"}:undefined}><span/><span/><span/></div>
      <div className="hero-content">
        <span className="eyebrow"><i className="eyebrow-dot"/> YOUR CREATIVE TOOLKIT STARTS HERE</span>
        <h1>{settings.hero}</h1>
        <p>{settings.tagline}</p>
        <form className="hero-search" action="/marketplace">
          <Search size={19}/>
          <input name="search" placeholder="What are you creating today?" aria-label="Search creative assets"/>
          <select name="type" aria-label="Asset type"><option value="">All assets</option><option>Templates</option><option>Footage</option><option>Music</option><option>Sound Effects</option></select>
          <button type="submit" aria-label="Search assets"><ArrowRight size={18}/></button>
        </form>
        <div className="hero-trending"><span>POPULAR:</span>{["Cinematic titles","Transitions","Reels templates","Sound effects"].map((x,i)=><Link key={x} href={"/marketplace?search="+encodeURIComponent(x)}>{x}{i!==3&&<b>·</b>}</Link>)}</div>
        <div className="hero-actions"><Link href="/marketplace" className="btn btn-primary">Explore the catalog <ArrowUpRight size={16}/></Link><Link href="/#membership" className="hero-sub-link">Discover membership <ChevronRight size={15}/></Link></div>
      </div>
      <div className="hero-side-note"><span>01 / 04</span><span>TOOLS FOR YOUR NEXT BIG IDEA</span></div>
    </section>
    <div className="software-strip"><span>MADE FOR YOUR WORKFLOW</span>{["After Effects","Premiere Pro","DaVinci Resolve","Final Cut Pro","Photoshop","Cinema 4D"].map(name=><b className="software-logo-item" key={name}>{settings.softwareLogos?.[name]?<img src={settings.softwareLogos[name]} alt={name}/>:name.toUpperCase()}</b>)}</div>

    <section className="section section-discover" style={settings.categoryBannerUrl?{backgroundImage:"linear-gradient(180deg,rgba(9,9,13,.78),rgba(9,9,13,.95)),url("+settings.categoryBannerUrl+")",backgroundSize:"cover",backgroundPosition:"center"}:undefined}>
      <div className="section-head"><div><span className="eyebrow">EXPLORE THE CATALOG</span><h2>Find the right asset for every idea.</h2><p>Creative resources, organized around the way you work.</p></div><Link href="/marketplace" className="text-link">View all categories <ArrowRight size={15}/></Link></div>
      {settings.categoryVideoUrl && <div className="site-media-preview"><MediaPlayer url={settings.categoryVideoUrl} title="Category preview" /></div>}
      <div className="category-grid category-grid-artlist">{categories.slice(0,12).map((category,i)=>{const media=settings.categoryMedia?.[category.slug];return <Link className="category-tile" href={"/marketplace?category="+encodeURIComponent(category.name)} key={category.slug} style={media?.imageUrl?{backgroundImage:"linear-gradient(0deg,rgba(8,7,11,.9),rgba(8,7,11,.22)),url("+media.imageUrl+")",backgroundSize:"cover",backgroundPosition:"center"}:undefined}>{media?.videoUrl&&<span className="category-tile-video-indicator" aria-label="Video disponible"><Play size={13}/></span>}<small>{String(i+1).padStart(2,"0")} / CREATIVE CATEGORY</small><strong>{category.name}<ArrowUpRight size={14}/></strong></Link>})}</div>
    </section>

    <section className="section section-collections">
      <div className="section-head"><div><span className="eyebrow">A LITTLE INSPIRATION</span><h2>Made for the way you create.</h2><p>Start with a collection and find the pieces that bring your vision together.</p></div></div>
      <div className="collection-grid">{collections.map((c,i)=><Link href={"/marketplace?category="+encodeURIComponent(c.category)} className={"collection-card collection-card-"+i} key={c.title}>{[settings.collection1VideoUrl,settings.collection2VideoUrl,settings.collection3VideoUrl][i]?<MediaPlayer url={[settings.collection1VideoUrl,settings.collection2VideoUrl,settings.collection3VideoUrl][i]!} title={c.title} className="collection-media" controls/>:<img src={[settings.collection1ImageUrl,settings.collection2ImageUrl,settings.collection3ImageUrl][i]||c.image} alt={c.title}/>}<span className="collection-shade"/><span className="collection-copy"><small>{c.tag}</small><b>{c.title}</b><em>Explore collection <ArrowUpRight size={14}/></em></span></Link>)}</div>
    </section>

    <section className="section section-products"><div className="section-head"><div><span className="eyebrow">THE COMMUNITY'S PICKS</span><h2>Trending with creators.</h2><p>Discover popular resources to move your next project forward.</p></div><Link href="/marketplace" className="text-link">Explore all assets <ArrowRight size={15}/></Link></div><div className="product-grid">{products.filter(p=>p.featured).slice(0,4).map(p=><ProductCard key={p.id} product={p}/>)}</div></section>

    <section className="creator-banner"><div><span className="eyebrow">YOUR NEXT PROJECT STARTS HERE</span><h2>Less searching.<br/><span className="gradient-text">More creating.</span></h2><p>One carefully organized destination for the creative assets that help turn good ideas into great work.</p><Link href="/marketplace" className="btn btn-primary">Browse the catalog <ArrowRight size={15}/></Link></div><div className="creator-orbit"><div className="orbit-ring"/><div className="orbit-core"><Play size={28} fill="currentColor"/></div><span className="orbit-label">CREATE WITHOUT LIMITS</span></div></section>

    <section className="section membership-section" id="membership"><div className="section-head"><div><span className="eyebrow">MEMBERSHIP</span><h2>Make room for more ideas.</h2><p>Choose the access that fits your creative journey.</p></div></div>
      <div className="pricing-grid">{plans.map((x,i)=><div className={"price-card "+(i===2?"featured":"")} key={x.n}><span className="eyebrow">{i===2?"CREATOR FAVORITE":"CREATOR PLAN"}</span><h3>{x.n}</h3><div className="amount">{x.p}</div><p>{x.d}</p><ul>{x.f.map(a=><li key={a}><Check size={13}/>{a}</li>)}</ul><Link href="/pricing" className={"btn "+(i===2?"btn-primary":"btn-secondary")}>Choose plan <ArrowRight size={14}/></Link></div>)}</div>
      <p className="pricing-note">Membership checkout is available in EUR via Stripe and in MGA via PAPI.</p>
    </section>
  </>;
}

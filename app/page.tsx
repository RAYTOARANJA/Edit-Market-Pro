import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Sparkles, ShieldCheck, Download, Play } from "lucide-react";
import { categories, products } from "@/lib/catalog";
import ProductCard from "@/components/product-card";

export default function Home() {
  return <>
    <section className="hero"><div className="hero-content">
      <span className="eyebrow">THE CREATOR'S RESOURCE DESTINATION</span>
      <h1>Make your next<br/><span className="gradient-text">great thing.</span></h1>
      <p>Discover premium creative assets, thoughtful templates and professional tools that help bring your ideas to life — beautifully and faster.</p>
      <div className="hero-actions"><Link href="/marketplace" className="btn btn-primary">Explore marketplace <ArrowUpRight size={16}/></Link><Link href="/#pricing" className="btn btn-secondary">Discover membership</Link></div>
      <div className="hero-note"><span><Check size={14}/> Curated creative resources</span><span><ShieldCheck size={14}/> Clear product details</span><span><Download size={14}/> Your library in one place</span></div>
    </div></section>
    <div className="software-strip"><b>AFTER EFFECTS</b><b>PREMIERE PRO</b><b>DAVINCI RESOLVE</b><b>FINAL CUT PRO</b><b>PHOTOSHOP</b><b>CINEMA 4D</b></div>
    <section className="section"><div className="section-head"><div><span className="eyebrow">HANDPICKED FOR YOUR WORKFLOW</span><h2>Explore creative categories</h2><p>Find the right resource for every stage of your creative process.</p></div><Link href="/marketplace" className="text-link">Browse all categories <ArrowRight size={15}/></Link></div>
      <div className="category-grid" id="categories">{categories.slice(0,16).map((c,i)=><Link className="category-tile" href={"/marketplace?category="+encodeURIComponent(c)} key={c}><small>{String(i+1).padStart(2,"0")} / CREATIVE TOOLS</small><strong>{c} <ArrowUpRight size={13} style={{display:"inline"}}/></strong></Link>)}</div>
    </section>
    <section className="section" style={{paddingTop:10}}><div className="section-head"><div><span className="eyebrow">THE EDIT</span><h2>Selected for creators</h2><p>Fresh inspiration and practical assets, all in one place.</p></div><Link href="/marketplace" className="text-link">View marketplace <ArrowRight size={15}/></Link></div><div className="product-grid">{products.filter(p=>p.featured).slice(0,4).map(p=><ProductCard key={p.id} product={p}/>)}</div></section>
    <section className="feature-band"><div><span className="eyebrow">A BETTER CREATIVE WORKFLOW</span><h2>Spend less time searching.<br/><span className="gradient-text">More time creating.</span></h2><p>Explore a growing collection of templates, motion graphics, footage, audio and tools selected to make your next project feel effortless.</p><Link href="/marketplace" className="btn btn-primary">Find your next asset <ArrowRight size={15}/></Link></div><Sparkles size={76} strokeWidth={1} color="#f19a9e"/></section>
    <section className="section" id="pricing"><div className="section-head"><div><span className="eyebrow">MEMBERSHIP</span><h2>Choose your creative access</h2><p>Membership presentation is ready. Billing and payment activation will be configured separately.</p></div></div>
      <div className="pricing-grid">{[{n:"Free",p:"€0",d:"Explore the marketplace",f:["Browse public products","Save favorites","Create your library"]},{n:"Pro",p:"€20",d:"Monthly access",f:["Member product access","Personal library","New releases"]},{n:"Pro+",p:"€60",d:"Quarterly access",f:["Everything in Pro","Expanded collections","Priority updates"]},{n:"Elite",p:"€240",d:"Yearly access",f:["Full premium experience","Curated bundles","Member updates"]}].map((x,i)=><div className={"price-card "+(i===2?"featured":"")} key={x.n}><span className="eyebrow">{i===2?"MOST POPULAR":"CREATOR PLAN"}</span><h3>{x.n}</h3><div className="amount">{x.p}</div><p>{x.d}</p><ul>{x.f.map(a=><li key={a}>{a}</li>)}</ul><Link href="/login" className={"btn "+(i===2?"btn-primary":"btn-secondary")}>Get started <ArrowRight size={14}/></Link></div>)}</div>
    </section>
  </>;
}
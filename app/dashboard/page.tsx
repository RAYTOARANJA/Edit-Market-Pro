"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Heart, Settings, ShoppingBag, ArrowUpRight, UserCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type OwnedProduct = { id: string; slug: string; title: string; thumbnail_url: string | null; price_eur: number; price_mga: number };

export default function Dashboard() {
  const [email,setEmail] = useState("");
  const [name,setName] = useState("");
  const [whatsapp,setWhatsapp] = useState("");
  const [marketingOptIn,setMarketingOptIn] = useState(false);
  const [owned,setOwned] = useState<OwnedProduct[]>([]);
  const [saved,setSaved] = useState<OwnedProduct[]>([]);
  const [ordersCount,setOrdersCount] = useState(0);
  const [notifications,setNotifications] = useState<any[]>([]);
  const [loading,setLoading] = useState(true);
  const [message,setMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { setMessage("Connectez-vous pour accéder à votre espace."); setLoading(false); return; }
      setEmail(auth.user.email || "");
      const [{ data: profile }, { data: orders }, { data: wishlist }, { data: notificationRows }] = await Promise.all([
        supabase.from("profiles").select("full_name,whatsapp_number,marketing_email_opt_in").eq("id",auth.user.id).maybeSingle(),
        supabase.from("orders").select("id,order_items(product_id,product_title,product_thumbnail_url,unit_price,currency)").eq("user_id",auth.user.id).eq("status","paid"),
        supabase.from("wishlist_items").select("product_id,products(id,slug,title,thumbnail_url,price_eur,price_mga)").eq("user_id",auth.user.id),
        supabase.from("notifications").select("id,title,message,status,created_at").eq("user_id",auth.user.id).eq("channel","in_app").order("created_at",{ascending:false}).limit(10)
      ]);
      setName(profile?.full_name || "");
      setWhatsapp(profile?.whatsapp_number || "");
      setMarketingOptIn(Boolean(profile?.marketing_email_opt_in));
      const purchases = (orders || []).flatMap((o:any) => (o.order_items || []).map((i:any) => ({ id:i.product_id || i.product_title, slug:"", title:i.product_title, thumbnail_url:i.product_thumbnail_url, price_eur:i.currency==="EUR"?Number(i.unit_price):0, price_mga:i.currency==="MGA"?Number(i.unit_price):0 })));
      const unique = Array.from(new Map(purchases.map((p:any)=>[p.id,p])).values()) as OwnedProduct[];
      setOwned(unique);
      setOrdersCount((orders || []).length);
      setSaved((wishlist || []).map((w:any)=>w.products).filter(Boolean));
      setNotifications(notificationRows || []);
      setLoading(false);
    };
    load().catch(()=>{setMessage("Impossible de charger votre espace. Réessayez.");setLoading(false);});
  }, []);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase=createClient();
    const { data }=await supabase.auth.getUser();
    if(!data.user) return;
    const {error}=await supabase.from("profiles").update({full_name:name,whatsapp_number:whatsapp,marketing_email_opt_in:marketingOptIn,marketing_email_opt_in_at:marketingOptIn?new Date().toISOString():null}).eq("id",data.user.id);
    setMessage(error ? error.message : "Profil mis à jour.");
  }

  async function removeWishlist(productId:string) {
    const supabase=createClient();
    const {data}=await supabase.auth.getUser();
    if(!data.user)return;
    await supabase.from("wishlist_items").delete().eq("product_id",productId).eq("user_id",data.user.id);
    setSaved(items=>items.filter(item=>item.id!==productId));
  }

  return <div className="dashboard-wrap"><div className="dashboard-grid">
    <aside className="dashboard-nav">
      <Link className="active" href="/dashboard"><BookOpen size={15}/> Overview</Link>
      <a href="#library"><ShoppingBag size={15}/> My library</a>
      <a href="#wishlist"><Heart size={15}/> Wishlist</a>
      <a href="#account"><Settings size={15}/> Account settings</a>
      <Link href="/orders"><ShoppingBag size={15}/> Order history</Link>
    </aside>
    <section className="dashboard-main">
      <span className="eyebrow">YOUR ACCOUNT</span><h1>Your creative library.</h1>
      <p className="muted">{email || "Your account"} {name ? "· "+name : ""}</p>
      <div className="stat-grid">
        <div className="stat-card"><small>Owned products</small><strong>{owned.length}</strong></div>
        <div className="stat-card"><small>Saved favorites</small><strong>{saved.length}</strong></div>
        <div className="stat-card"><small>Paid orders</small><strong>{ordersCount}</strong></div>
      </div>
      {loading ? <p className="notice">Loading your account…</p> : <>
        <div id="library" className="section-head"><div><h2 style={{fontSize:22}}>My library</h2><p>Products from your verified paid orders.</p></div><Link href="/marketplace" className="text-link">Explore assets <ArrowUpRight size={14}/></Link></div>
        {owned.length ? <div className="page-grid">{owned.map(p=><article className="product-card" key={p.id}><div className="product-image-wrap">{p.thumbnail_url&&<img src={p.thumbnail_url} alt={p.title} className="product-image"/>}</div><div className="product-title">{p.title}</div><Link className="btn btn-primary" href="/downloads">Open downloads</Link></article>)}</div> : <div className="notice">Your library is empty. Products appear here after payment is verified. <Link href="/marketplace" style={{textDecoration:"underline"}}>Browse assets</Link>.</div>}
        <div id="wishlist" className="section-head" style={{marginTop:45}}><div><h2 style={{fontSize:22}}>Wishlist</h2><p>Your saved products.</p></div></div>
        {saved.length ? <div className="page-grid">{saved.map(p=><article className="product-card" key={p.id}><div className="product-image-wrap">{p.thumbnail_url&&<img src={p.thumbnail_url} alt={p.title} className="product-image"/>}</div><div className="product-title">{p.title}</div><button className="btn btn-secondary" onClick={()=>removeWishlist(p.id)}>Remove from wishlist</button></article>)}</div> : <p className="muted">No favorites saved yet.</p>}
        <div className="section-head" style={{marginTop:45}}><div><h2 style={{fontSize:22}}>Notifications</h2><p>Messages from Edit Market Pro.</p></div></div>
        {notifications.length ? <div style={{display:"grid",gap:10}}>{notifications.map((n:any)=><div className="stat-card" key={n.id}><strong>{n.title}</strong><p>{n.message}</p><small>{new Date(n.created_at).toLocaleDateString("fr-FR")}</small></div>)}</div> : <p className="muted">No notifications yet.</p>}
        <div id="account" className="section-head" style={{marginTop:45}}><div><h2 style={{fontSize:22}}>Account settings</h2><p>Update your contact details.</p></div></div>
        <form className="admin-form" onSubmit={saveProfile}>
          <div className="field"><label>Email</label><input value={email} disabled/></div>
          <div className="field"><label>Full name</label><input value={name} onChange={e=>setName(e.target.value)}/></div>
          <div className="field full"><label>WhatsApp number</label><input type="tel" value={whatsapp} onChange={e=>setWhatsapp(e.target.value)}/></div>
          <div className="field full"><label style={{display:"flex",gap:10,alignItems:"flex-start"}}><input type="checkbox" checked={marketingOptIn} onChange={e=>setMarketingOptIn(e.target.checked)}/> J’accepte de recevoir par email les actualités, nouveautés et offres de Edit Market Pro. Je peux retirer mon accord à tout moment.</label></div>
          <div className="field full"><button className="btn btn-primary" type="submit"><UserCircle size={15}/> Save profile</button></div>
        </form>
      </>}
      {message&&<p className="notice" role="status" style={{marginTop:16}}>{message}</p>}
    </section>
  </div></div>;
}

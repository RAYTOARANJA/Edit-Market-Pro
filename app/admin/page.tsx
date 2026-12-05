"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, Package, Palette, Settings, Save, Plus, Trash2, Pencil, RefreshCw, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_EMAIL } from "@/lib/admin-config";

type Category = { id:string; name:string; slug:string; is_active:boolean };
type ProductRow = { id:string; title:string; slug:string; category_id:string|null; software:string; description:string|null; price_eur:number; price_mga:number; thumbnail_url:string|null; preview_video_url:string|null; status:string; formats:string[]|null; compatibility:string[]|null; is_featured:boolean };
type Plan = { id:string; code:string; name:string; price_eur:number; price_mga:number; billing_interval:string; is_active:boolean };

const emptyProduct = { title:"", slug:"", category_id:"", software:"Universal", description:"", price_eur:"", price_mga:"", thumbnail_url:"", preview_video_url:"", download_url:"", formats:"", compatibility:"", status:"draft", is_featured:false };

export default function AdminPage() {
  const [ready,setReady]=useState(false);
  const [authorized,setAuthorized]=useState(false);
  const [products,setProducts]=useState<ProductRow[]>([]);
  const [categories,setCategories]=useState<Category[]>([]);
  const [categoryName,setCategoryName]=useState("");
  const [categorySlug,setCategorySlug]=useState("");
  const [editingCategoryId,setEditingCategoryId]=useState<string|null>(null);
  const [plans,setPlans]=useState<Plan[]>([]);
  const [orders,setOrders]=useState<any[]>([]);
  const [orderSearch,setOrderSearch]=useState("");
  const [orderStatus,setOrderStatus]=useState("all");
  const [orderPage,setOrderPage]=useState(1);
  const [orderTotal,setOrderTotal]=useState(0);
  const [waTitle,setWaTitle]=useState("");
  const [waMessage,setWaMessage]=useState("");
  const [waCategoryId,setWaCategoryId]=useState("");
  const [waRecipients,setWaRecipients]=useState<any[]>([]);
  const [inAppTitle,setInAppTitle]=useState("");
  const [inAppMessage,setInAppMessage]=useState("");
  const [inAppCategoryId,setInAppCategoryId]=useState("");
  const [form,setForm]=useState(emptyProduct);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [settings,setSettings]=useState({brand:"Edit Market Pro",tagline:"Premium creative resources for every creator.",hero:"Make your next great thing."});

  const load=async()=>{
    const supabase=createClient();
    const {data:auth}=await supabase.auth.getUser();
    if(!auth.user){setReady(true);return;}
    const {data:profile}=await supabase.from("profiles").select("role").eq("id",auth.user.id).maybeSingle();
    if(profile?.role!=="admin" || auth.user.email?.trim().toLowerCase()!==ADMIN_EMAIL || !auth.user.email_confirmed_at){setReady(true);return;}
    setAuthorized(true);
    const [p,c,pl,s]=await Promise.all([
      supabase.from("products").select("id,title,slug,category_id,software,description,price_eur,price_mga,thumbnail_url,preview_video_url,status,formats,compatibility,is_featured").order("created_at",{ascending:false}),
      supabase.from("categories").select("id,name,slug,is_active").order("sort_order"),
      supabase.from("plans").select("id,code,name,price_eur,price_mga,billing_interval,is_active").order("sort_order"),
      supabase.from("site_settings").select("key,value"),
    ]);
    if(p.data)setProducts(p.data as ProductRow[]);
    if(c.data)setCategories(c.data as Category[]);
    if(pl.data)setPlans(pl.data as Plan[]);
    const saved=Object.fromEntries((s.data||[]).map((x:any)=>[x.key,x.value]));
    if(saved.storefront) setSettings(v=>({...v,...saved.storefront}));
    setReady(true);
  };

  useEffect(()=>{load().catch(()=>{setNotice("Impossible de charger les données administrateur.");setReady(true);});},[]);


  useEffect(()=>{
    if(!authorized)return;
    let cancelled=false;
    const loadOrders=async()=>{
      const supabase=createClient();
      let query=supabase.from("orders").select("id,order_number,status,currency,total,created_at,customer_email,payments(provider,status)",{count:"exact"}).order("created_at",{ascending:false});
      const term=orderSearch.trim().replace(/[,%()]/g," ").slice(0,80);
      if(term)query=query.or("order_number.ilike.%"+term+"%,customer_email.ilike.%"+term+"%");
      if(orderStatus!=="all")query=query.eq("status",orderStatus);
      const {data,count,error}=await query.range((orderPage-1)*10,orderPage*10-1);
      if(cancelled)return;
      if(error){setNotice("Impossible de rechercher les commandes : "+error.message);setOrders([]);setOrderTotal(0);return;}
      setOrders(data||[]);setOrderTotal(count||0);
    };
    loadOrders().catch(()=>{if(!cancelled)setNotice("Erreur lors du chargement des commandes.");});
    return ()=>{cancelled=true;};
  },[authorized,orderSearch,orderStatus,orderPage]);

  const markOrderRefunded=async(orderId:string)=>{
    if(!window.confirm("Marquer cette commande comme remboursée et retirer l'accès aux téléchargements ? Cette action ne déclenche pas le remboursement d'argent chez Stripe ou PAPI."))return;
    const response=await fetch("/api/admin/orders/"+orderId+"/refund",{method:"POST"});
    const result=await response.json().catch(()=>({}));
    if(!response.ok){setNotice(result.error||"Impossible de mettre la commande à jour.");return;}
    setNotice("Commande marquée comme remboursée. L'accès numérique est révoqué.");
    await load();
  };

  const saveCategory=async(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const name=categoryName.trim();
    const slug=categorySlug.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    if(!name||!slug){setNotice("Le nom et le slug de la catégorie sont obligatoires.");return;}
    setBusy(true);
    const supabase=createClient();
    const result=editingCategoryId
      ? await supabase.from("categories").update({name,slug}).eq("id",editingCategoryId)
      : await supabase.from("categories").insert({name,slug,is_active:true});
    setBusy(false);
    if(result.error){setNotice("Erreur catégorie : "+result.error.message);return;}
    setCategoryName("");setCategorySlug("");setEditingCategoryId(null);
    setNotice("Catégorie enregistrée.");await load();
  };

  const deleteCategory=async(id:string)=>{
    if(!window.confirm("Supprimer cette catégorie ? Les produits associés resteront sans catégorie."))return;
    const supabase=createClient();
    const {error}=await supabase.from("categories").delete().eq("id",id);
    setNotice(error?"Suppression impossible : "+error.message:"Catégorie supprimée.");
    await load();
  };

  const setField=(key:string,value:any)=>setForm(v=>({...v,[key]:value}));
  const edit=async(product:ProductRow)=>{
    const supabase=createClient();
    const {data:delivery}=await supabase.from("product_downloads").select("external_url").eq("product_id",product.id).eq("is_active",true).order("sort_order").limit(1).maybeSingle();
    setEditingId(product.id);
    setForm({title:product.title,slug:product.slug,category_id:product.category_id||"",software:product.software||"Universal",description:product.description||"",price_eur:String(product.price_eur),price_mga:String(product.price_mga),thumbnail_url:product.thumbnail_url||"",preview_video_url:product.preview_video_url||"",download_url:delivery?.external_url||"",formats:(product.formats||[]).join(", "),compatibility:(product.compatibility||[]).join(", "),status:product.status,is_featured:product.is_featured});
    window.scrollTo({top:0,behavior:"smooth"});
  };

  const saveProduct=async(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setBusy(true);setNotice("");
    const supabase=createClient();
    const payload={title:form.title.trim(),slug:form.slug.trim().toLowerCase(),category_id:form.category_id||null,software:form.software,description:form.description,price_eur:Number(form.price_eur||0),price_mga:Number(form.price_mga||0),thumbnail_url:form.thumbnail_url||null,preview_video_url:form.preview_video_url||null,formats:form.formats.split(",").map(x=>x.trim()).filter(Boolean),compatibility:form.compatibility.split(",").map(x=>x.trim()).filter(Boolean),status:form.status,is_featured:form.is_featured};
    const result=editingId
      ? await supabase.from("products").update(payload).eq("id",editingId).select("id").single()
      : await supabase.from("products").insert(payload).select("id").single();
    if(result.error){setNotice("Erreur produit : "+result.error.message);setBusy(false);return;}
    const productId=result.data.id;
    await supabase.from("product_downloads").delete().eq("product_id",productId);
    if(form.download_url.trim()){
      const {error}=await supabase.from("product_downloads").insert({product_id:productId,label:"Téléchargement principal",external_url:form.download_url.trim(),sort_order:0,is_active:true});
      if(error){setNotice("Produit enregistré, mais lien de téléchargement non enregistré : "+error.message);setBusy(false);await load();return;}
    }
    setForm(emptyProduct);setEditingId(null);setNotice("Produit enregistré dans Supabase.");setBusy(false);await load();
  };

  const deleteProduct=async(id:string)=>{
    if(!window.confirm("Supprimer ce produit ?"))return;
    const supabase=createClient();
    const {error}=await supabase.from("products").delete().eq("id",id);
    setNotice(error?"Suppression impossible : "+error.message:"Produit supprimé.");
    await load();
  };

  const savePlan=async(plan:Plan)=>{
    const supabase=createClient();
    const {error}=await supabase.from("plans").update({price_eur:plan.price_eur,price_mga:plan.price_mga,billing_interval:plan.billing_interval,is_active:plan.is_active}).eq("id",plan.id);
    setNotice(error?"Erreur plan : "+error.message:"Tarif du plan enregistré.");
  };

  const sendInAppNotification=async()=>{
    if(!inAppTitle.trim()||!inAppMessage.trim()){setNotice("Ajoute un titre et un message.");return;}
    const supabase=createClient();
    const {data,error}=await supabase.rpc("admin_send_in_app_notification",{
      p_title:inAppTitle.trim(),p_message:inAppMessage.trim(),p_category_id:inAppCategoryId||null
    });
    if(error){setNotice("Impossible d'envoyer la notification : "+error.message);return;}
    setNotice("Notification envoyée à "+data+" client(s).");
    setInAppTitle("");setInAppMessage("");
  };

  const prepareWhatsApp=async()=>{
    const supabase=createClient();
    const {data,error}=await supabase.rpc("get_whatsapp_recipients",{p_category_id:waCategoryId||null});
    if(error){setNotice("Impossible de charger les destinataires : "+error.message);return;}
    setWaRecipients(data||[]);
    setNotice((data||[]).length+" destinataire(s) WhatsApp trouvé(s).");
  };

  const saveWhatsAppCampaign=async()=>{
    if(!waTitle.trim()||!waMessage.trim()){setNotice("Ajoute un titre et un message.");return;}
    const supabase=createClient();
    const {data:auth}=await supabase.auth.getUser();
    const {error}=await supabase.from("whatsapp_campaigns").insert({
      title:waTitle.trim(),message:waMessage.trim(),category_id:waCategoryId||null,status:"draft",created_by:auth.user?.id||null
    });
    if(error){setNotice("Impossible d'enregistrer la campagne : "+error.message);return;}
    setNotice("Campagne enregistrée. Ouvre WhatsApp pour envoyer chaque message.");
  };

  const saveSettings=async(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const supabase=createClient();
    const {data:auth}=await supabase.auth.getUser();
    const {error}=await supabase.from("site_settings").upsert({key:"storefront",value:settings,updated_by:auth.user?.id||null});
    setNotice(error?"Erreur paramètres : "+error.message:"Paramètres enregistrés dans Supabase.");
  };

  if(!ready)return <div className="dashboard-wrap"><p className="notice">Chargement de l'administration…</p></div>;
  if(!authorized)return <div className="dashboard-wrap"><div className="notice">Accès administrateur non confirmé. Connecte-toi avec le compte administrateur vérifié <strong>{ADMIN_EMAIL}</strong>.</div></div>;

  return <div className="dashboard-wrap"><div className="dashboard-grid">
    <aside className="dashboard-nav"><Link className="active" href="/admin"><LayoutDashboard size={15}/> Overview</Link><Link href="/admin/email"><Mail size={15}/> Email Marketing</Link><a href="#products"><Package size={15}/> Products</a><a href="#appearance"><Palette size={15}/> Appearance</a><a href="#plans"><Settings size={15}/> Plans</a></aside>
    <section className="dashboard-main">
      <span className="eyebrow">CONTROL CENTER</span><h1>Admin workspace.</h1><p className="muted">Gestion réelle des produits, tarifs et paramètres enregistrés dans Supabase.</p>
      <div className="stat-grid"><div className="stat-card"><small>Products</small><strong>{products.length}</strong></div><div className="stat-card"><small>Categories</small><strong>{categories.length}</strong></div><div className="stat-card"><small>Membership plans</small><strong>{plans.length}</strong></div></div>

      <div id="categories" className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Category management</h2><p>Créer, renommer et supprimer les catégories de la marketplace.</p></div></div>
      <form className="admin-form" onSubmit={saveCategory}>
        <div className="field"><label>Category name</label><input required value={categoryName} onChange={e=>{setCategoryName(e.target.value);if(!editingCategoryId)setCategorySlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));}} placeholder="Motion Graphics"/></div>
        <div className="field"><label>Category slug</label><input required value={categorySlug} onChange={e=>setCategorySlug(e.target.value)} placeholder="motion-graphics"/></div>
        <div className="field full" style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="btn btn-primary" type="submit" disabled={busy}>{editingCategoryId?"Update category":"Create category"}</button>{editingCategoryId&&<button className="btn btn-secondary" type="button" onClick={()=>{setEditingCategoryId(null);setCategoryName("");setCategorySlug("");}}>Cancel</button>}</div>
      </form>
      <div style={{display:"grid",gap:8,marginTop:14}}>{categories.map(category=><div className="stat-card" key={category.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><div><strong>{category.name}</strong><small style={{display:"block"}}>/{category.slug} · {category.is_active?"Active":"Inactive"}</small></div><div style={{display:"flex",gap:8}}><button className="btn btn-secondary" type="button" onClick={()=>{setEditingCategoryId(category.id);setCategoryName(category.name);setCategorySlug(category.slug);}}><Pencil size={14}/></button><button className="btn btn-secondary" type="button" onClick={()=>deleteCategory(category.id)}><Trash2 size={14}/></button></div></div>)}</div>

      <div className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Orders and receipts</h2><p>Recherche par numéro, adresse e-mail ou statut. 10 commandes par page.</p></div></div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",margin:"14px 0"}}><input aria-label="Rechercher une commande" placeholder="Numéro de commande ou e-mail" value={orderSearch} onChange={e=>{setOrderSearch(e.target.value);setOrderPage(1);}}/><select aria-label="Filtrer par statut" value={orderStatus} onChange={e=>{setOrderStatus(e.target.value);setOrderPage(1);}}><option value="all">Tous les statuts</option><option value="pending">En attente</option><option value="paid">Payée</option><option value="failed">Échouée</option><option value="refunded">Remboursée</option></select></div>
      {orders.length ? orders.map(order=><div className="stat-card" key={order.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:10}}>
        <div><strong style={{fontSize:14}}>{order.order_number}</strong><small style={{display:"block"}}>{order.customer_email||"Client"} · {order.total} {order.currency} · {order.status}</small><small>{(order.payments||[]).map((p:any)=>p.provider+" / "+p.status).join(" · ")}</small></div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{order.status==="paid"&&<><a className="btn btn-secondary" href={"/api/admin/orders/"+order.id+"/receipt"}>Download PDF</a><button className="btn btn-secondary" onClick={()=>markOrderRefunded(order.id)}>Marquer remboursée</button></>}</div>
      </div>) : <p className="muted">Aucune commande pour ce filtre.</p>}
      <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:14,marginTop:18}}><button className="btn btn-secondary" disabled={orderPage<=1} onClick={()=>setOrderPage(p=>p-1)}>Précédent</button><span>Page {orderPage} / {Math.max(1,Math.ceil(orderTotal/10))} · {orderTotal} commandes</span><button className="btn btn-secondary" disabled={orderPage>=Math.ceil(orderTotal/10)} onClick={()=>setOrderPage(p=>p+1)}>Suivant</button></div>

      <div id="products" className="section-head"><div><h2 style={{fontSize:22}}>Product management</h2><p>Créer et modifier les produits publiés dans la marketplace.</p></div><button className="btn btn-secondary" onClick={()=>{setForm(emptyProduct);setEditingId(null);}}><Plus size={14}/> New product</button></div>
      <form className="admin-form" onSubmit={saveProduct}>
        <div className="field"><label>Product name</label><input required value={form.title} onChange={e=>setField("title",e.target.value)}/></div>
        <div className="field"><label>Slug (URL)</label><input required value={form.slug} onChange={e=>setField("slug",e.target.value)}/></div>
        <div className="field"><label>Category</label><select value={form.category_id} onChange={e=>setField("category_id",e.target.value)}><option value="">Choose category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="field"><label>Software</label><input value={form.software} onChange={e=>setField("software",e.target.value)}/></div>
        <div className="field full"><label>Description</label><textarea value={form.description} onChange={e=>setField("description",e.target.value)}/></div>
        <div className="field"><label>Price EUR</label><input type="number" min="0" step="0.01" required value={form.price_eur} onChange={e=>setField("price_eur",e.target.value)}/></div>
        <div className="field"><label>Price MGA</label><input type="number" min="0" step="1" required value={form.price_mga} onChange={e=>setField("price_mga",e.target.value)}/></div>
        <div className="field"><label>Thumbnail URL</label><input type="url" value={form.thumbnail_url} onChange={e=>setField("thumbnail_url",e.target.value)}/></div>
        <div className="field"><label>Preview video URL</label><input type="url" value={form.preview_video_url} onChange={e=>setField("preview_video_url",e.target.value)}/></div>
        <div className="field full"><label>Direct download URL (private)</label><input type="url" value={form.download_url} onChange={e=>setField("download_url",e.target.value)} placeholder="https://…"/></div>
        <div className="field"><label>Formats (comma separated)</label><input value={form.formats} onChange={e=>setField("formats",e.target.value)} placeholder="AEP, MOGRT"/></div>
        <div className="field"><label>Compatibility (comma separated)</label><input value={form.compatibility} onChange={e=>setField("compatibility",e.target.value)} placeholder="After Effects 2022+"/></div>
        <div className="field"><label>Status</label><select value={form.status} onChange={e=>setField("status",e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
        <div className="field"><label><input type="checkbox" checked={form.is_featured} onChange={e=>setField("is_featured",e.target.checked)}/> Featured product</label></div>
        <div className="field full"><button className="btn btn-primary" type="submit" disabled={busy}><Save size={15}/>{busy?"Saving…":editingId?"Update product":"Create product"}</button>{editingId&&<button type="button" className="btn btn-secondary" onClick={()=>{setEditingId(null);setForm(emptyProduct);}}>Cancel edit</button>}</div>
      </form>

      <div className="admin-product-list">{products.map(p=><div className="stat-card" key={p.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:10}}><div><strong style={{fontSize:14}}>{p.title}</strong><small style={{display:"block"}}>{p.status} · €{Number(p.price_eur).toFixed(2)} · {Number(p.price_mga).toLocaleString("fr-FR")} Ar</small></div><div style={{display:"flex",gap:8}}><button className="btn btn-secondary" onClick={()=>edit(p)}><Pencil size={14}/></button><button className="btn btn-secondary" onClick={()=>deleteProduct(p.id)}><Trash2 size={14}/></button></div></div>)}</div>

      <div id="plans" className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Membership plans</h2><p>Les prix peuvent être modifiés ici.</p></div></div>
      {plans.map(plan=><div className="admin-form" key={plan.id} style={{marginBottom:12}}><div className="field"><label>{plan.name} · EUR</label><input type="number" min="0" step="0.01" value={plan.price_eur} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,price_eur:Number(e.target.value)}:x))}/></div><div className="field"><label>{plan.name} · MGA</label><input type="number" min="0" step="1" value={plan.price_mga} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,price_mga:Number(e.target.value)}:x))}/></div><div className="field"><label>Billing interval</label><select value={plan.billing_interval} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,billing_interval:e.target.value}:x))}><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="6_months">6 months</option><option value="yearly">Yearly</option><option value="2_years">2 years</option><option value="lifetime">Lifetime</option></select></div><div className="field"><label><input type="checkbox" checked={plan.is_active} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,is_active:e.target.checked}:x))}/> Active</label></div><div className="field full"><button className="btn btn-secondary" onClick={()=>savePlan(plan)}><Save size={14}/> Save {plan.name}</button></div></div>)}

      <div className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>In-app notifications</h2><p>Envoyer un message dans le tableau de bord client, à tous les clients ou à ceux ayant acheté dans une catégorie.</p></div></div>
      <div className="admin-form">
        <div className="field"><label>Notification title</label><input value={inAppTitle} onChange={e=>setInAppTitle(e.target.value)} placeholder="New release"/></div>
        <div className="field"><label>Target category</label><select value={inAppCategoryId} onChange={e=>setInAppCategoryId(e.target.value)}><option value="">All customers</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
        <div className="field full"><label>Message</label><textarea value={inAppMessage} onChange={e=>setInAppMessage(e.target.value)} placeholder="Write your notification…"/></div>
        <div className="field full"><button className="btn btn-primary" type="button" onClick={sendInAppNotification}>Send in-app notification</button></div>
      </div>

      <div className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>WhatsApp campaigns</h2><p>Préparer un message pour les clients ayant acheté dans une catégorie. L'envoi se fait dans WhatsApp, destinataire par destinataire.</p></div></div>
      <div className="admin-form">
        <div className="field"><label>Campaign title</label><input value={waTitle} onChange={e=>setWaTitle(e.target.value)} placeholder="New product announcement"/></div>
        <div className="field"><label>Target category</label><select value={waCategoryId} onChange={e=>{setWaCategoryId(e.target.value);setWaRecipients([]);}}><option value="">All customers with WhatsApp</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
        <div className="field full"><label>Message</label><textarea value={waMessage} onChange={e=>setWaMessage(e.target.value)} placeholder="Write your customer message…"/></div>
        <div className="field full" style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="btn btn-secondary" type="button" onClick={prepareWhatsApp}>Find recipients</button><button className="btn btn-primary" type="button" onClick={saveWhatsAppCampaign}>Save campaign</button></div>
      </div>
      {waRecipients.length>0&&<div style={{display:"grid",gap:8,marginTop:14}}>{waRecipients.map((recipient:any)=><div className="stat-card" key={recipient.user_id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><div><strong>{recipient.full_name||"Customer"}</strong><small style={{display:"block"}}>{recipient.whatsapp_number}</small></div><a className="btn btn-secondary" href={"https://wa.me/"+String(recipient.whatsapp_number).replace(/[^0-9]/g,"")+"?text="+encodeURIComponent(waMessage)} target="_blank" rel="noreferrer">Open WhatsApp</a></div>)}</div>}

      <div id="appearance" className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Store settings</h2><p>Les paramètres seront persistés maintenant ; le redesign visuel reste pour la dernière phase.</p></div></div>
      <form className="admin-form" onSubmit={saveSettings}><div className="field"><label>Brand name</label><input value={settings.brand} onChange={e=>setSettings(v=>({...v,brand:e.target.value}))}/></div><div className="field"><label>Hero headline</label><input value={settings.hero} onChange={e=>setSettings(v=>({...v,hero:e.target.value}))}/></div><div className="field full"><label>Tagline</label><textarea value={settings.tagline} onChange={e=>setSettings(v=>({...v,tagline:e.target.value}))}/></div><div className="field full"><button className="btn btn-primary" type="submit"><Save size={15}/> Save settings</button></div></form>
      {notice&&<p className="notice" role="status" style={{marginTop:16}}>{notice}</p>}
      <button className="btn btn-secondary" style={{marginTop:18}} onClick={()=>load()}><RefreshCw size={14}/> Refresh data</button>
    </section>
  </div></div>;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, Package, Palette, Settings, Save, Plus, Trash2, Pencil, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Category = { id:string; name:string; slug:string; is_active:boolean };
type ProductRow = { id:string; title:string; slug:string; category_id:string|null; software:string; description:string|null; price_eur:number; price_mga:number; thumbnail_url:string|null; preview_video_url:string|null; status:string; formats:string[]|null; compatibility:string[]|null; required_plan_code:string|null; is_featured:boolean };
type Plan = { id:string; code:string; name:string; price_eur:number; price_mga:number; billing_interval:string; features:string[]; is_active:boolean };

const emptyProduct = { title:"", slug:"", category_id:"", software:"Universal", description:"", price_eur:"", price_mga:"", thumbnail_url:"", preview_video_url:"", download_url:"", formats:"", compatibility:"", required_plan_code:"", status:"draft", is_featured:false };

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
  const [subscriptions,setSubscriptions]=useState<any[]>([]);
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
  const [settings,setSettings]=useState<any>({
    brand:"Edit Market Pro",tagline:"Premium creative resources for every creator.",hero:"Make your next great thing.",
    heroVideoUrl:"",heroImageUrl:"",marketplaceBannerUrl:"",categoryBannerUrl:"",categoryVideoUrl:"",
    collection1ImageUrl:"",collection2ImageUrl:"",collection3ImageUrl:"",collection1VideoUrl:"",collection2VideoUrl:"",collection3VideoUrl:"",categoryMedia:{},softwareLogos:{},customFonts:[],headingFont:"",bodyFont:""
  });

  const load=async()=>{
    const supabase=createClient();
    const {data:auth}=await supabase.auth.getUser();
    if(!auth.user){setReady(true);return;}
    const {data:profile}=await supabase.from("profiles").select("role").eq("id",auth.user.id).maybeSingle();
    if(profile?.role!=="admin"){setReady(true);return;}
    setAuthorized(true);
    const [p,c,pl,s,o,subs]=await Promise.all([
      supabase.from("products").select("id,title,slug,category_id,software,description,price_eur,price_mga,thumbnail_url,preview_video_url,status,formats,compatibility,required_plan_code,is_featured").order("created_at",{ascending:false}),
      supabase.from("categories").select("id,name,slug,is_active").order("sort_order"),
      supabase.from("plans").select("id,code,name,price_eur,price_mga,billing_interval,features,is_active").order("sort_order"),
      supabase.from("site_settings").select("key,value"),
      supabase.from("orders").select("id,order_number,status,currency,total,created_at,customer_email,payments(provider,status)").order("created_at",{ascending:false}).limit(50),
      supabase.from("subscriptions").select("id,user_id,plan_id,provider,provider_subscription_id,status,started_at,expires_at,cancel_at_period_end,created_at,plans(name)").order("created_at",{ascending:false}).limit(100)
    ]);
    if(p.data)setProducts(p.data as ProductRow[]);
    if(c.data)setCategories(c.data as Category[]);
    if(pl.data)setPlans(pl.data as Plan[]);
    if(o.data)setOrders(o.data as any[]);
    if(subs.data)setSubscriptions(subs.data as any[]);
    const saved=Object.fromEntries((s.data||[]).map((x:any)=>[x.key,x.value]));
    if(saved.storefront) setSettings((v:any)=>({...v,...saved.storefront,softwareLogos:{...v.softwareLogos,...(saved.storefront.softwareLogos||{})},customFonts:Array.isArray(saved.storefront.customFonts)?saved.storefront.customFonts:[]}));
    setReady(true);
  };

  useEffect(()=>{load().catch(()=>{setNotice("Impossible de charger les données administrateur.");setReady(true);});},[]);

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
    setForm({title:product.title,slug:product.slug,category_id:product.category_id||"",software:product.software||"Universal",description:product.description||"",price_eur:String(product.price_eur),price_mga:String(product.price_mga),thumbnail_url:product.thumbnail_url||"",preview_video_url:product.preview_video_url||"",download_url:delivery?.external_url||"",formats:(product.formats||[]).join(", "),compatibility:(product.compatibility||[]).join(", "),required_plan_code:product.required_plan_code||"",status:product.status,is_featured:product.is_featured});
    window.scrollTo({top:0,behavior:"smooth"});
  };

  const saveProduct=async(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setBusy(true);setNotice("");
    const supabase=createClient();
    const payload={title:form.title.trim(),slug:form.slug.trim().toLowerCase(),category_id:form.category_id||null,software:form.software,description:form.description,price_eur:Number(form.price_eur||0),price_mga:Number(form.price_mga||0),thumbnail_url:form.thumbnail_url||null,preview_video_url:form.preview_video_url||null,formats:form.formats.split(",").map(x=>x.trim()).filter(Boolean),compatibility:form.compatibility.split(",").map(x=>x.trim()).filter(Boolean),required_plan_code:form.required_plan_code||null,status:form.status,is_featured:form.is_featured};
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
    const {error}=await supabase.from("plans").update({price_eur:plan.price_eur,price_mga:plan.price_mga,billing_interval:plan.billing_interval,features:plan.features,is_active:plan.is_active}).eq("id",plan.id);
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

  const uploadAsset=async(file:File,target:string)=>{
    const extension=file.name.split(".").pop()?.toLowerCase()||"";
    const isFont=["ttf","otf","woff","woff2"].includes(extension);
    const isVideo=["mp4","webm"].includes(extension);
    const maxSize=isVideo?25*1024*1024:isFont?5*1024*1024:8*1024*1024;
    if(!["ttf","otf","woff","woff2","jpg","jpeg","png","webp","gif","svg","mp4","webm"].includes(extension)){
      setNotice("Format non accepté. Images : JPG, PNG, WEBP, GIF, SVG. Vidéos : MP4, WEBM. Polices : TTF, OTF, WOFF, WOFF2.");return;
    }
    if(file.size>maxSize){setNotice("Fichier trop volumineux. Limite : "+(isVideo?"25 Mo":isFont?"5 Mo":"8 Mo")+". Pour les vidéos, préfère un lien externe.");return;}
    setBusy(true);setNotice("");
    try{
      const supabase=createClient();
      const safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g,"-").slice(-90);
      const path=(isFont?"fonts":isVideo?"videos":"images")+"/"+Date.now()+"-"+crypto.randomUUID()+"-"+safeName;
      const {error}=await supabase.storage.from("site-media").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:file.type||"application/octet-stream"});
      if(error)throw error;
      const {data}=supabase.storage.from("site-media").getPublicUrl(path);
      if(target==="product-thumbnail")setField("thumbnail_url",data.publicUrl);
      else if(target==="product-video")setField("preview_video_url",data.publicUrl);
      else if(target.startsWith("logo:"))setSettings((v:any)=>({...v,softwareLogos:{...(v.softwareLogos||{}),[target.slice(5)]:data.publicUrl}}));
      else if(target.startsWith("category-image:")||target.startsWith("category-video:")){
        const [kind,slug]=target.split(":");
        setSettings((v:any)=>({...v,categoryMedia:{...(v.categoryMedia||{}),[slug]:{...(v.categoryMedia?.[slug]||{}),[kind==="category-image"?"imageUrl":"videoUrl"]:data.publicUrl}}}));
      }
      else if(target==="font"){
        const fontName=file.name.replace(/\.(ttf|otf|woff2?)$/i,"").replace(/[-_.]+/g," ").replace(/[^a-zA-Z0-9 ]/g,"").trim();
        setSettings((v:any)=>({...v,customFonts:[...(v.customFonts||[]),{name:fontName,url:data.publicUrl,format:extension}]}));
      }else setSettings((v:any)=>({...v,[target]:data.publicUrl}));
      setNotice("Fichier importé. Enregistre ensuite les paramètres pour conserver les changements.");
    }catch(error){setNotice("Import impossible : "+(error instanceof Error?error.message:"erreur inconnue"));}
    finally{setBusy(false);}
  };

  const saveSettings=async(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const supabase=createClient();
    const {data:auth}=await supabase.auth.getUser();
    const {error}=await supabase.from("site_settings").upsert({key:"storefront",value:settings,updated_by:auth.user?.id||null});
    setNotice(error?"Erreur paramètres : "+error.message:"Paramètres enregistrés dans Supabase.");
  };

  if(!ready)return <div className="dashboard-wrap"><p className="notice">Chargement de l'administration…</p></div>;
  if(!authorized)return <div className="dashboard-wrap"><div className="notice">Accès administrateur non confirmé. Connecte-toi avec le compte administrateur vérifié <strong>editmarketpronew@gmail.com</strong>.</div></div>;

  return <div className="dashboard-wrap"><div className="dashboard-grid">
    <aside className="dashboard-nav"><Link className="active" href="/admin"><LayoutDashboard size={15}/> Overview</Link><a href="#products"><Package size={15}/> Products</a><a href="#appearance"><Palette size={15}/> Appearance</a><a href="#plans"><Settings size={15}/> Plans</a></aside>
    <section className="dashboard-main">
      <span className="eyebrow">CONTROL CENTER</span><h1>Admin workspace.</h1><p className="muted">Gestion réelle des produits, tarifs et paramètres enregistrés dans Supabase.</p>
      <div className="stat-grid"><div className="stat-card"><small>Products</small><strong>{products.length}</strong></div><div className="stat-card"><small>Categories</small><strong>{categories.length}</strong></div><div className="stat-card"><small>Membership plans</small><strong>{plans.length}</strong></div><div className="stat-card"><small>Orders</small><strong>{orders.length}</strong></div><div className="stat-card"><small>Subscriptions</small><strong>{subscriptions.filter((x:any)=>x.status==="active"&&(!x.expires_at||new Date(x.expires_at)>new Date())).length}</strong></div></div>

      <div id="categories" className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Category management</h2><p>Créer, renommer et supprimer les catégories de la marketplace.</p></div></div>
      <form className="admin-form" onSubmit={saveCategory}>
        <div className="field"><label>Category name</label><input required value={categoryName} onChange={e=>{setCategoryName(e.target.value);if(!editingCategoryId)setCategorySlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));}} placeholder="Motion Graphics"/></div>
        <div className="field"><label>Category slug</label><input required value={categorySlug} onChange={e=>setCategorySlug(e.target.value)} placeholder="motion-graphics"/></div>
        <div className="field full" style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="btn btn-primary" type="submit" disabled={busy}>{editingCategoryId?"Update category":"Create category"}</button>{editingCategoryId&&<button className="btn btn-secondary" type="button" onClick={()=>{setEditingCategoryId(null);setCategoryName("");setCategorySlug("");}}>Cancel</button>}</div>
      </form>
      <div style={{display:"grid",gap:8,marginTop:14}}>{categories.map(category=><div className="stat-card" key={category.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><div><strong>{category.name}</strong><small style={{display:"block"}}>/{category.slug} · {category.is_active?"Active":"Inactive"}</small></div><div style={{display:"flex",gap:8}}><button className="btn btn-secondary" type="button" onClick={()=>{setEditingCategoryId(category.id);setCategoryName(category.name);setCategorySlug(category.slug);}}><Pencil size={14}/></button><button className="btn btn-secondary" type="button" onClick={()=>deleteCategory(category.id)}><Trash2 size={14}/></button></div></div>)}</div>

      <div className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Orders and receipts</h2><p>Historique des commandes et reçus PDF.</p></div></div>
      {orders.length ? orders.map(order=><div className="stat-card" key={order.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:10}}>
        <div><strong style={{fontSize:14}}>{order.order_number}</strong><small style={{display:"block"}}>{order.customer_email||"Client"} · {order.total} {order.currency} · {order.status}</small><small>{(order.payments||[]).map((p:any)=>p.provider+" / "+p.status).join(" · ")}</small></div>
        <a className="btn btn-secondary" href={"/api/admin/orders/"+order.id+"/receipt"}>Download PDF</a>
      </div>) : <p className="muted">Aucune commande pour le moment.</p>}

      <div id="products" className="section-head"><div><h2 style={{fontSize:22}}>Product management</h2><p>Créer et modifier les produits publiés dans la marketplace.</p></div><button className="btn btn-secondary" onClick={()=>{setForm(emptyProduct);setEditingId(null);}}><Plus size={14}/> New product</button></div>
      <form className="admin-form" onSubmit={saveProduct}>
        <div className="field"><label>Product name</label><input required value={form.title} onChange={e=>setField("title",e.target.value)}/></div>
        <div className="field"><label>Slug (URL)</label><input required value={form.slug} onChange={e=>setField("slug",e.target.value)}/></div>
        <div className="field"><label>Category</label><select value={form.category_id} onChange={e=>setField("category_id",e.target.value)}><option value="">Choose category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="field"><label>Software</label><input value={form.software} onChange={e=>setField("software",e.target.value)}/></div>
        <div className="field full"><label>Description</label><textarea value={form.description} onChange={e=>setField("description",e.target.value)}/></div>
        <div className="field"><label>Price EUR</label><input type="number" min="0" step="0.01" required value={form.price_eur} onChange={e=>setField("price_eur",e.target.value)}/></div>
        <div className="field"><label>Price MGA</label><input type="number" min="0" step="1" required value={form.price_mga} onChange={e=>setField("price_mga",e.target.value)}/></div>
        <div className="field"><label>Thumbnail image URL</label><input type="url" value={form.thumbnail_url} onChange={e=>setField("thumbnail_url",e.target.value)} placeholder="https://…"/><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"product-thumbnail")}/><small>Colle une URL ou importe une image (8 Mo max).</small></div>
        <div className="field"><label>Preview video URL</label><input type="url" value={form.preview_video_url} onChange={e=>setField("preview_video_url",e.target.value)} placeholder="YouTube, Vimeo ou lien MP4/WEBM"/><input type="file" accept="video/mp4,video/webm" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"product-video")}/><small>Colle un lien externe ou importe une courte vidéo (25 Mo max).</small></div>
        <div className="field full"><label>Direct download URL (private)</label><input type="url" value={form.download_url} onChange={e=>setField("download_url",e.target.value)} placeholder="https://…"/></div>
        <div className="field"><label>Formats (comma separated)</label><input value={form.formats} onChange={e=>setField("formats",e.target.value)} placeholder="AEP, MOGRT"/></div>
        <div className="field"><label>Compatibility (comma separated)</label><input value={form.compatibility} onChange={e=>setField("compatibility",e.target.value)} placeholder="After Effects 2022+"/></div>
        <div className="field"><label>Status</label><select value={form.status} onChange={e=>setField("status",e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div><div className="field"><label>Membership access</label><select value={form.required_plan_code} onChange={e=>setField("required_plan_code",e.target.value)}><option value="">Individual purchase (default)</option><option value="pro">Pro members</option><option value="pro_plus">Pro+ members</option><option value="elite">Elite members</option></select><small>Higher plans include access to lower membership tiers. Individual purchase remains unchanged by default.</small></div>
        <div className="field"><label><input type="checkbox" checked={form.is_featured} onChange={e=>setField("is_featured",e.target.checked)}/> Featured product</label></div>
        <div className="field full"><button className="btn btn-primary" type="submit" disabled={busy}><Save size={15}/>{busy?"Saving…":editingId?"Update product":"Create product"}</button>{editingId&&<button type="button" className="btn btn-secondary" onClick={()=>{setEditingId(null);setForm(emptyProduct);}}>Cancel edit</button>}</div>
      </form>

      <div className="admin-product-list">{products.map(p=><div className="stat-card" key={p.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:10}}><div><strong style={{fontSize:14}}>{p.title}</strong><small style={{display:"block"}}>{p.status} · €{Number(p.price_eur).toFixed(2)} · {Number(p.price_mga).toLocaleString("fr-FR")} Ar</small></div><div style={{display:"flex",gap:8}}><button className="btn btn-secondary" onClick={()=>edit(p)}><Pencil size={14}/></button><button className="btn btn-secondary" onClick={()=>deleteProduct(p.id)}><Trash2 size={14}/></button></div></div>)}</div>

      <div id="plans" className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Membership plans</h2><p>Les prix peuvent être modifiés ici.</p></div></div>
      {plans.map(plan=><div className="admin-form" key={plan.id} style={{marginBottom:12}}><div className="field"><label>{plan.name} · EUR</label><input type="number" min="0" step="0.01" value={plan.price_eur} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,price_eur:Number(e.target.value)}:x))}/></div><div className="field"><label>{plan.name} · MGA</label><input type="number" min="0" step="1" value={plan.price_mga} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,price_mga:Number(e.target.value)}:x))}/></div><div className="field"><label>Billing interval</label><select value={plan.billing_interval} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,billing_interval:e.target.value}:x))}><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="6_months">6 months</option><option value="yearly">Yearly</option><option value="2_years">2 years</option><option value="lifetime">Lifetime</option></select></div><div className="field"><label><input type="checkbox" checked={plan.is_active} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,is_active:e.target.checked}:x))}/> Active</label></div><div className="field full"><label>Benefits shown to customers (one per line)</label><textarea rows={4} value={(plan.features||[]).join("\n")} onChange={e=>setPlans(rows=>rows.map(x=>x.id===plan.id?{...x,features:e.target.value.split("\n").map(v=>v.trim()).filter(Boolean)}:x))} placeholder="Member product access\nPersonal library\nNew releases"/></div><div className="field full"><button className="btn btn-secondary" onClick={()=>savePlan(plan)}><Save size={14}/> Save {plan.name}</button></div></div>)}

      <div className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Customer subscriptions</h2><p>Abonnements enregistrés et leur état actuel.</p></div></div>
      {subscriptions.length ? subscriptions.map((subscription:any)=><div className="stat-card" key={subscription.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:10}}>
        <div><strong>{(Array.isArray(subscription.plans)?subscription.plans[0]:subscription.plans)?.name||subscription.plan_id||"Membership"}</strong><small style={{display:"block"}}>{subscription.user_id} · {subscription.provider} · {subscription.status||"unknown"}</small><small>{subscription.expires_at?new Date(subscription.expires_at).toLocaleDateString("fr-FR"):"Sans date de fin"}{subscription.cancel_at_period_end?" · Annulation prévue":""}</small></div>
        {subscription.status==="active"&&!subscription.cancel_at_period_end&&<button className="btn btn-secondary" type="button" onClick={async()=>{const response=await fetch("/api/subscriptions/cancel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subscriptionId:subscription.id})});const result=await response.json();if(!response.ok){setNotice(result.error||"Impossible d'annuler l'abonnement.");return;}setSubscriptions(rows=>rows.map(x=>x.id===subscription.id?{...x,status:result.cancelAtPeriodEnd?x.status:"cancelled",cancel_at_period_end:result.cancelAtPeriodEnd}:x));setNotice(result.cancelAtPeriodEnd?"Annulation programmée à la fin de la période payée.":"Abonnement annulé.");}}>Annuler</button>}
      </div>) : <p className="muted">Aucun abonnement enregistré pour le moment.</p>}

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
      <form className="admin-form" onSubmit={saveSettings}>
        <div className="field"><label>Brand name</label><input value={settings.brand} onChange={e=>setSettings((v:any)=>({...v,brand:e.target.value}))}/></div>
        <div className="field"><label>Hero headline</label><input value={settings.hero} onChange={e=>setSettings((v:any)=>({...v,hero:e.target.value}))}/></div>
        <div className="field full"><label>Tagline</label><textarea value={settings.tagline} onChange={e=>setSettings((v:any)=>({...v,tagline:e.target.value}))}/></div>
        <div className="field"><label>Accueil — vidéo d'arrière-plan (URL)</label><input type="url" value={settings.heroVideoUrl||""} onChange={e=>setSettings((v:any)=>({...v,heroVideoUrl:e.target.value}))} placeholder="Lien MP4/WEBM, YouTube ou Vimeo"/><input type="file" accept="video/mp4,video/webm" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"heroVideoUrl")}/></div>
        <div className="field"><label>Accueil — image de remplacement (URL)</label><input type="url" value={settings.heroImageUrl||""} onChange={e=>setSettings((v:any)=>({...v,heroImageUrl:e.target.value}))} placeholder="https://…"/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"heroImageUrl")}/></div>
        <div className="field"><label>Bannière marketplace (URL)</label><input type="url" value={settings.marketplaceBannerUrl||""} onChange={e=>setSettings((v:any)=>({...v,marketplaceBannerUrl:e.target.value}))} placeholder="https://…"/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"marketplaceBannerUrl")}/></div>
        <div className="field"><label>Bannière des catégories (URL)</label><input type="url" value={settings.categoryBannerUrl||""} onChange={e=>setSettings((v:any)=>({...v,categoryBannerUrl:e.target.value}))} placeholder="https://…"/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"categoryBannerUrl")}/></div>
        <div className="field"><label>Vidéo des catégories (URL)</label><input type="url" value={settings.categoryVideoUrl||""} onChange={e=>setSettings((v:any)=>({...v,categoryVideoUrl:e.target.value}))} placeholder="YouTube, Vimeo ou MP4/WEBM"/><input type="file" accept="video/mp4,video/webm" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"categoryVideoUrl")}/></div>
        <div className="field"><label>Image collection 1 (URL)</label><input type="url" value={settings.collection1ImageUrl||""} onChange={e=>setSettings((v:any)=>({...v,collection1ImageUrl:e.target.value}))}/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"collection1ImageUrl")}/></div>
        <div className="field"><label>Image collection 2 (URL)</label><input type="url" value={settings.collection2ImageUrl||""} onChange={e=>setSettings((v:any)=>({...v,collection2ImageUrl:e.target.value}))}/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"collection2ImageUrl")}/></div>
        <div className="field"><label>Image collection 3 (URL)</label><input type="url" value={settings.collection3ImageUrl||""} onChange={e=>setSettings((v:any)=>({...v,collection3ImageUrl:e.target.value}))}/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"collection3ImageUrl")}/></div>
        {["collection1VideoUrl","collection2VideoUrl","collection3VideoUrl"].map((key,index)=><div className="field" key={key}><label>Vidéo collection {index+1} (URL)</label><input type="url" value={settings[key]||""} onChange={e=>setSettings((v:any)=>({...v,[key]:e.target.value}))} placeholder="YouTube, Vimeo ou MP4/WEBM"/><input type="file" accept="video/mp4,video/webm" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],key)}/></div>)}
        <div className="field full"><strong>Médias par catégorie</strong><small>Chaque catégorie peut avoir sa propre bannière et sa vidéo. Les liens externes sont recommandés pour les vidéos longues.</small></div>
        {categories.map(category=><div className="field full" key={category.id}><strong>{category.name}</strong><label>Image / bannière URL</label><input type="url" value={settings.categoryMedia?.[category.slug]?.imageUrl||""} onChange={e=>setSettings((v:any)=>({...v,categoryMedia:{...(v.categoryMedia||{}),[category.slug]:{...(v.categoryMedia?.[category.slug]||{}),imageUrl:e.target.value}}}))} placeholder="https://…"/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"category-image:"+category.slug)}/><label>Vidéo de présentation URL</label><input type="url" value={settings.categoryMedia?.[category.slug]?.videoUrl||""} onChange={e=>setSettings((v:any)=>({...v,categoryMedia:{...(v.categoryMedia||{}),[category.slug]:{...(v.categoryMedia?.[category.slug]||{}),videoUrl:e.target.value}}}))} placeholder="YouTube, Vimeo ou MP4/WEBM"/><input type="file" accept="video/mp4,video/webm" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"category-video:"+category.slug)}/></div>)}
        <div className="field full"><strong>Logos des logiciels</strong><small>Pour chaque logiciel, colle une URL d'image ou importe un petit logo.</small></div>
        {["After Effects","Premiere Pro","DaVinci Resolve","Final Cut Pro","Photoshop","Cinema 4D"].map(name=><div className="field" key={name}><label>{name} — logo URL</label><input type="url" value={settings.softwareLogos?.[name]||""} onChange={e=>setSettings((v:any)=>({...v,softwareLogos:{...(v.softwareLogos||{}),[name]:e.target.value}}))} placeholder="https://…"/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"logo:"+name)}/></div>)}
        <div className="field full"><strong>Polices personnalisées</strong><small>Importe TTF, OTF, WOFF ou WOFF2 (5 Mo maximum par police).</small><input type="file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" onChange={e=>e.target.files?.[0]&&uploadAsset(e.target.files[0],"font")}/></div>
        {(settings.customFonts||[]).map((font:any,index:number)=><div className="field" key={font.url}><label>{font.name} ({font.format})</label><div style={{display:"flex",gap:8,alignItems:"center"}}><span>{font.url}</span><button className="btn btn-secondary" type="button" onClick={()=>setSettings((v:any)=>({...v,customFonts:v.customFonts.filter((_:any,i:number)=>i!==index)}))}>Remove</button></div></div>)}
        <div className="field"><label>Police des titres</label><select value={settings.headingFont||""} onChange={e=>setSettings((v:any)=>({...v,headingFont:e.target.value}))}><option value="">Police par défaut</option>{(settings.customFonts||[]).map((font:any)=><option key={font.url} value={font.name}>{font.name}</option>)}</select></div>
        <div className="field"><label>Police du texte</label><select value={settings.bodyFont||""} onChange={e=>setSettings((v:any)=>({...v,bodyFont:e.target.value}))}><option value="">Police par défaut</option>{(settings.customFonts||[]).map((font:any)=><option key={font.url} value={font.name}>{font.name}</option>)}</select></div>
        <div className="field full"><button className="btn btn-primary" type="submit"><Save size={15}/> Save all settings and media</button></div>
      </form>
      {notice&&<p className="notice" role="status" style={{marginTop:16}}>{notice}</p>}
      <button className="btn btn-secondary" style={{marginTop:18}} onClick={()=>load()}><RefreshCw size={14}/> Refresh data</button>
    </section>
  </div></div>;
}

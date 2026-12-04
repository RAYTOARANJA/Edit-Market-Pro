"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, LockKeyhole, PackageCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type DownloadRow={download_id:string;product_id:string;product_title:string;label:string;order_id:string|null;order_created_at:string|null};

export default function DownloadsPage(){
  const [items,setItems]=useState<DownloadRow[]>([]);
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    const load=async()=>{
      const supabase=createClient();
      const {data:auth}=await supabase.auth.getUser();
      if(!auth.user){setMessage("Connectez-vous pour voir vos téléchargements.");setLoading(false);return;}
      const {data,error}=await supabase.rpc("list_owned_product_downloads");
      if(error)setMessage("Impossible de charger les téléchargements : "+error.message);
      else setItems((data||[]) as DownloadRow[]);
      setLoading(false);
    };
    load().catch(()=>{setMessage("Erreur lors du chargement.");setLoading(false);});
  },[]);
  return <div className="auth-wrap"><div className="auth-card" style={{maxWidth:760}}>
    <span className="eyebrow">YOUR DOWNLOADS</span><h1>Your files and member access.</h1>
    <p>Les liens sont disponibles après paiement confirmé ou avec un abonnement actif autorisé.</p>
    {loading?<p className="notice">Chargement…</p>:items.length?<div style={{display:"grid",gap:12,marginTop:22}}>{items.map(item=><div className="stat-card" key={item.download_id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14}}><div><strong>{item.product_title}</strong><small style={{display:"block"}}>{item.label}{item.order_created_at?" · "+new Date(item.order_created_at).toLocaleDateString("fr-FR"):" · Membership access"}</small></div><a className="btn btn-primary" href={"/api/downloads/"+item.download_id}><Download size={15}/> Download</a></div>)}</div>:<div className="notice"><LockKeyhole size={15} style={{display:"inline",marginRight:6}}/>{message||"Aucun téléchargement disponible. Achète un produit ou active le forfait requis pour accéder aux contenus membres."}</div>}
    <Link href="/marketplace" className="btn btn-secondary" style={{width:"100%",marginTop:22}}><PackageCheck size={15}/> Browse marketplace</Link>
  </div></div>;
}

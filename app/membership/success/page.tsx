"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function MembershipSuccessPage(){
  const [status,setStatus]=useState("Vérification de ton abonnement…");
  const [plan,setPlan]=useState("");
  useEffect(()=>{
    const load=async()=>{
      const reference=new URLSearchParams(window.location.search).get("reference");
      if(!reference){setStatus("Référence d'abonnement manquante.");return;}
      const supabase=createClient();
      const {data:auth}=await supabase.auth.getUser();
      if(!auth.user){setStatus("Connecte-toi avec le compte utilisé lors du paiement pour consulter ton abonnement.");return;}
      const {data,error}=await supabase.from("membership_subscriptions").select("status,current_period_end,plans(name)").eq("checkout_reference",reference).eq("user_id",auth.user.id).maybeSingle();
      if(error||!data){setStatus("Ton paiement est en cours de vérification. Consulte ton espace dans quelques instants.");return;}
      const planRow=Array.isArray(data.plans)?data.plans[0]:data.plans;
      setPlan(planRow?.name||"Abonnement");
      setStatus(data.status==="active"?"Ton abonnement est actif.":data.status==="pending"?"Paiement en attente de confirmation.":"État : "+data.status);
    };
    load().catch(()=>setStatus("Impossible de récupérer le statut pour le moment."));
  },[]);
  return <div className="auth-wrap"><div className="auth-card"><span className="eyebrow">MEMBERSHIP</span><h1>{plan||"Merci !"}</h1><p>{status}</p><Link href="/dashboard" className="btn btn-primary">Accéder à mon espace</Link><Link href="/pricing" className="btn btn-secondary" style={{marginTop:10}}>Voir les forfaits</Link></div></div>;
}

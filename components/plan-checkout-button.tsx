"use client";

import { useState } from "react";

export default function PlanCheckoutButton({ planCode, free = false }: { planCode: string; free?: boolean }) {
  const [currency,setCurrency]=useState<"EUR"|"MGA">("EUR");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const start=async()=>{
    setBusy(true);setMessage("");
    try{
      const response=await fetch("/api/subscriptions/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({planCode,currency})});
      const result=await response.json();
      if(response.status===401){window.location.href="/login?next="+encodeURIComponent("/pricing");return;}
      if(!response.ok||!result.url)throw new Error(result.error||"Impossible de démarrer l'abonnement.");
      window.location.assign(result.url);
    }catch(error){setMessage(error instanceof Error?error.message:"Une erreur est survenue.");setBusy(false);}
  };
  return <div style={{display:"grid",gap:9,marginTop:16}}>
    {!free&&<div className="field"><label>Devise de paiement</label><select value={currency} onChange={e=>setCurrency(e.target.value as "EUR"|"MGA")}><option value="EUR">EUR — Stripe (international)</option><option value="MGA">MGA — PAPI (Madagascar)</option></select></div>}
    <button type="button" className="btn btn-primary" disabled={busy} onClick={start}>{busy?"Préparation…":free?"Activer gratuitement":"Choisir ce forfait"}</button>
    {message&&<p className="notice" role="status">{message}</p>}
  </div>;
}

"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Application route error:", error); }, [error]);
  return <main style={{minHeight:"65vh",display:"grid",placeItems:"center",padding:"48px 20px"}}>
    <section style={{maxWidth:560,textAlign:"center",padding:32,border:"1px solid #ffffff22",borderRadius:18,background:"#111116"}}>
      <p className="eyebrow">UNE ERREUR EST SURVENUE</p>
      <h1 style={{fontSize:32,margin:"16px 0"}}>Cette page rencontre un problème.</h1>
      <p style={{color:"#aaa4b0",lineHeight:1.7}}>Une erreur inattendue empêche l'affichage de cette page. Réessaie ou retourne à l'accueil.</p>
      {error.digest && <p style={{color:"#777",fontSize:11}}>Référence : {error.digest}</p>}
      <div style={{display:"flex",justifyContent:"center",gap:10,flexWrap:"wrap",marginTop:24}}>
        <button className="btn btn-primary" onClick={() => reset()}>Réessayer</button>
        <Link className="btn btn-secondary" href="/">Retour à l'accueil</Link>
      </div>
    </section>
  </main>;
}

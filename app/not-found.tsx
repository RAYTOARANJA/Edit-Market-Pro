"use client";

import Link from "next/link";

export default function NotFound() {
  return <main style={{minHeight:"65vh",display:"grid",placeItems:"center",padding:"48px 20px"}}>
    <section style={{maxWidth:560,textAlign:"center",padding:32,border:"1px solid #ffffff22",borderRadius:18,background:"#111116"}}>
      <p className="eyebrow">ERREUR 404</p>
      <h1 style={{fontSize:32,margin:"16px 0"}}>Page introuvable.</h1>
      <p style={{color:"#aaa4b0",lineHeight:1.7}}>Cette adresse n'existe pas ou la page a été déplacée.</p>
      <div style={{display:"flex",justifyContent:"center",gap:10,flexWrap:"wrap",marginTop:24}}>
        <button className="btn btn-secondary" onClick={() => window.history.back()}>Retour</button>
        <Link className="btn btn-primary" href="/">Retour à l'accueil</Link>
      </div>
    </section>
  </main>;
}

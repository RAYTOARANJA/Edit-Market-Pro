"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function RouteError({error,reset,title,description,backHref="/"}:{
  error:Error & {digest?:string};
  reset:()=>void;
  title:string;
  description:string;
  backHref?:string;
}){
  useEffect(()=>{console.error("Route error:",error);},[error]);
  return <main role="alert" style={{maxWidth:760,margin:"48px auto",padding:"32px 5%",textAlign:"center"}}>
    <div className="notice" style={{padding:28}}>
      <span className="eyebrow">UN PROBLÈME EST SURVENU</span>
      <h1 style={{fontSize:28,margin:"14px 0"}}>{title}</h1>
      <p style={{lineHeight:1.7}}>{description}</p>
      {error.digest&&<small>Référence : {error.digest}</small>}
      <div style={{display:"flex",justifyContent:"center",gap:10,flexWrap:"wrap",marginTop:20}}>
        <button className="btn btn-primary" onClick={()=>reset()}>Réessayer</button>
        <Link className="btn btn-secondary" href={backHref}>Retour</Link>
      </div>
    </div>
  </main>;
}

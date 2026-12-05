import Link from "next/link";
export type ContentSection={title:string;body:string;bullets?:string[]};
export default function ContentPage({eyebrow,title,description,sections,action,legalReview}:{eyebrow:string;title:string;description:string;sections:ContentSection[];action?:{label:string;href:string};legalReview?:boolean}){
return <div className="section" style={{maxWidth:920,margin:"0 auto",padding:"70px 5.5% 100px"}}>
{legalReview&&<div role="note" style={{padding:16,marginBottom:24,border:"1px solid #d9a44188",borderRadius:12,background:"#8a641522"}}><strong>Document provisoire — à faire relire par un juriste avant lancement.</strong><p style={{margin:"8px 0 0",lineHeight:1.6}}>L’identité légale du vendeur, son adresse, ses informations d’immatriculation et fiscales, le droit applicable et la juridiction doivent être complétés et validés avant publication définitive.</p></div>}
<div className="page-intro" style={{padding:"0 0 28px"}}><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
<div style={{display:"grid",gap:24}}>{sections.map(section=><section className="stat-card" key={section.title} style={{padding:24}}><h2 style={{fontSize:19,marginBottom:10}}>{section.title}</h2><p style={{lineHeight:1.8,color:"var(--muted, #aaa)"}}>{section.body}</p>{section.bullets&&<ul style={{margin:"14px 0 0",paddingLeft:22,lineHeight:1.9,color:"var(--muted, #aaa)"}}>{section.bullets.map(item=><li key={item}>{item}</li>)}</ul>}</section>)}</div>
{action&&<Link className="btn btn-primary" href={action.href} style={{marginTop:28}}>{action.label}</Link>}
</div>}

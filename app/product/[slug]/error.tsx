"use client";
import RouteError from "@/components/route-error";
export default function Error(props:{error:Error & {digest?:string};reset:()=>void}){return <RouteError {...props} title="Cette fiche produit est indisponible." description="Une erreur empêche le chargement de cette fiche. Tu peux réessayer ou revenir au catalogue." backHref="/marketplace" />;}

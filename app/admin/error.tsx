"use client";
import RouteError from "@/components/route-error";
export default function Error(props:{error:Error & {digest?:string};reset:()=>void}){return <RouteError {...props} title="Le tableau d'administration a rencontré une erreur." description="Tes données ne sont pas supprimées. Réessaie de charger le tableau de bord." backHref="/" />;}

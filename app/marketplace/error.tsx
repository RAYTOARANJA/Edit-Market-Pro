"use client";
import RouteError from "@/components/route-error";
export default function Error(props:{error:Error & {digest?:string};reset:()=>void}){return <RouteError {...props} title="La marketplace ne répond pas." description="Impossible de charger le catalogue. Réessaie dans quelques instants." backHref="/" />;}

"use client";
import RouteError from "@/components/route-error";
export default function Error(props:{error:Error & {digest?:string};reset:()=>void}){return <RouteError {...props} title="Le paiement n'a pas pu être préparé." description="Aucun paiement ne doit être considéré comme confirmé ici. Vérifie ton historique de commandes avant de recommencer." backHref="/orders" />;}

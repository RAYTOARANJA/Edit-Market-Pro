import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(_request:Request,{params}:{params:Promise<{orderId:string}>}){
 const {orderId}=await params;
 if(!UUID_RE.test(orderId))return NextResponse.json({error:"Identifiant de commande invalide."},{status:400});
 try{await requireAdmin();}catch{return NextResponse.json({error:"Accès administrateur refusé."},{status:403});}
 const admin=createAdminClient();
 const {data:order,error:lookupError}=await admin.from("orders").select("id,status").eq("id",orderId).maybeSingle();
 if(lookupError)return NextResponse.json({error:"Impossible de vérifier la commande."},{status:500});
 if(!order)return NextResponse.json({error:"Commande introuvable."},{status:404});
 if(order.status==="refunded")return NextResponse.json({success:true,alreadyRefunded:true});
 if(order.status!=="paid")return NextResponse.json({error:"Seules les commandes payées peuvent être marquées comme remboursées."},{status:409});
 const {error:paymentError}=await admin.from("payments").update({status:"refunded"}).eq("order_id",orderId).eq("status","succeeded");
 if(paymentError)return NextResponse.json({error:"Impossible de mettre à jour le paiement."},{status:500});
 const {error:orderError}=await admin.from("orders").update({status:"refunded",updated_at:new Date().toISOString()}).eq("id",orderId).eq("status","paid");
 if(orderError)return NextResponse.json({error:"Impossible de mettre à jour la commande."},{status:500});
 return NextResponse.json({success:true,notice:"Accès numérique révoqué. Aucun remboursement monétaire n'a été demandé au prestataire."});
}

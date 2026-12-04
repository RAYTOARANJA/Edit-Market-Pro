import { NextResponse } from "next/server";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request:Request){
  let body:{subscriptionId?:string};
  try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request."},{status:400});}
  if(typeof body.subscriptionId!=="string"||!/^[0-9a-f-]{36}$/i.test(body.subscriptionId))return NextResponse.json({error:"Invalid subscription."},{status:400});
  const userClient=await createUserClient();
  const {data:auth}=await userClient.auth.getUser();
  if(!auth.user)return NextResponse.json({error:"Sign in first."},{status:401});
  const {data:profile}=await userClient.from("profiles").select("role").eq("id",auth.user.id).maybeSingle();
  const adminAccess=profile?.role==="admin"&&auth.user.email?.toLowerCase()==="editmarketpronew@gmail.com"&&Boolean(auth.user.email_confirmed_at);
  const admin=createAdminClient();
  let query=admin.from("membership_subscriptions").select("*").eq("id",body.subscriptionId);
  if(!adminAccess)query=query.eq("user_id",auth.user.id);
  const {data:membership,error}=await query.maybeSingle();
  if(error||!membership)return NextResponse.json({error:"Subscription not found."},{status:404});
  if(membership.provider==="stripe"&&membership.provider_subscription_id){
    const secret=process.env.STRIPE_SECRET_KEY;
    if(!secret)return NextResponse.json({error:"Stripe is not configured."},{status:503});
    const form=new URLSearchParams({cancel_at_period_end:"true"});
    const response=await fetch("https://api.stripe.com/v1/subscriptions/"+encodeURIComponent(membership.provider_subscription_id),{
      method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/x-www-form-urlencoded"},body:form.toString(),cache:"no-store"
    });
    const result=await response.json();
    if(!response.ok)return NextResponse.json({error:result?.error?.message||"Stripe could not schedule cancellation."},{status:502});
    const {error:updateError}=await admin.from("membership_subscriptions").update({cancel_at_period_end:true,current_period_end:result.current_period_end?new Date(result.current_period_end*1000).toISOString():membership.current_period_end,updated_at:new Date().toISOString()}).eq("id",membership.id);
    if(updateError)return NextResponse.json({error:"Cancellation was sent to Stripe but could not be saved locally."},{status:500});
    return NextResponse.json({success:true,cancelAtPeriodEnd:true});
  }
  const {error:updateError}=await admin.from("membership_subscriptions").update({status:"cancelled",cancel_at_period_end:false,updated_at:new Date().toISOString()}).eq("id",membership.id);
  if(updateError)return NextResponse.json({error:"Could not cancel this membership."},{status:500});
  return NextResponse.json({success:true,cancelAtPeriodEnd:false});
}

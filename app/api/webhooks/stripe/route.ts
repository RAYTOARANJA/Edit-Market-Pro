import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendOrderConfirmationEmail } from "@/lib/order-email";

export const runtime = "nodejs";

function verifyStripeSignature(rawBody:string,signatureHeader:string,secret:string){
 const parts=signatureHeader.split(",").map(part=>part.trim());
 const timestamp=parts.find(part=>part.startsWith("t="))?.slice(2);
 const signatures=parts.filter(part=>part.startsWith("v1=")).map(part=>part.slice(3));
 if(!timestamp||!signatures.length)return false;
 const ts=Number(timestamp);if(!Number.isFinite(ts)||Math.abs(Date.now()/1000-ts)>300)return false;
 const expected=createHmac("sha256",secret).update(timestamp+"."+rawBody,"utf8").digest();
 return signatures.some(candidate=>{try{const b=Buffer.from(candidate,"hex");return b.length===expected.length&&timingSafeEqual(expected,b);}catch{return false;}});
}

async function resolvePaymentIntentId(object:any,secret:string):Promise<string|null>{
 const direct=object?.payment_intent;
 if(typeof direct==="string")return direct;
 if(typeof direct?.id==="string")return direct.id;
 const chargeId=typeof object?.charge==="string"?object.charge:object?.charge?.id;
 if(!chargeId)return null;
 const response=await fetch("https://api.stripe.com/v1/charges/"+encodeURIComponent(chargeId),{
  headers:{Authorization:"Bearer "+secret},cache:"no-store"
 });
 if(!response.ok)return null;
 const charge=await response.json();
 return typeof charge.payment_intent==="string"?charge.payment_intent:charge.payment_intent?.id||null;
}

async function markRefundOrDispute(event:any,secret:string){
 const object=event.data?.object;
 const paymentIntentId=await resolvePaymentIntentId(object,secret);
 if(!paymentIntentId)throw new Error("Stripe refund/dispute has no resolvable payment intent.");
 const piResponse=await fetch("https://api.stripe.com/v1/payment_intents/"+encodeURIComponent(paymentIntentId),{
  headers:{Authorization:"Bearer "+secret},cache:"no-store"
 });
 if(!piResponse.ok)throw new Error("Unable to retrieve the Stripe payment intent.");
 const paymentIntent=await piResponse.json();
 const orderId=paymentIntent.metadata?.order_id;
 if(typeof orderId!=="string")throw new Error("Stripe payment intent has no order reference.");
 const admin=createAdminClient();
 const {data:payment,error:lookupError}=await admin.from("payments")
  .select("id,order_id,status,provider_payload").eq("order_id",orderId).eq("provider","stripe").maybeSingle();
 if(lookupError||!payment)throw new Error("Matching Stripe payment record was not found.");
 if(payment.status==="refunded")return {duplicate:true};
 const now=new Date().toISOString();
 const payload={...(payment.provider_payload||{}),payment_intent_id:paymentIntentId,[event.type==="charge.refunded"?"stripe_refund_event":"stripe_dispute_event"]:event.id};
 const {error:paymentError}=await admin.from("payments").update({status:"refunded",provider_payload:payload}).eq("id",payment.id);
 if(paymentError)throw paymentError;
 const {error:orderError}=await admin.from("orders").update({status:"refunded",updated_at:now}).eq("id",orderId);
 if(orderError)throw orderError;
 return {duplicate:false};
}

export async function POST(request:Request){
 const secret=process.env.STRIPE_WEBHOOK_SECRET;
 const apiKey=process.env.STRIPE_SECRET_KEY;
 if(!secret||!apiKey||!process.env.SUPABASE_SERVICE_ROLE_KEY)return NextResponse.json({error:"Stripe webhook is not configured."},{status:503});
 const rawBody=await request.text();
 if(!verifyStripeSignature(rawBody,request.headers.get("stripe-signature")||"",secret))return NextResponse.json({error:"Invalid Stripe signature."},{status:400});
 let event:any;try{event=JSON.parse(rawBody);}catch{return NextResponse.json({error:"Invalid event payload."},{status:400});}
 try{
  if(event.type==="charge.refunded"||event.type==="charge.dispute.created"){
   const result=await markRefundOrDispute(event,apiKey);
   return NextResponse.json({received:true,...result});
  }
  const session=event?.data?.object;
  const paidEvent=event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded";
  const failedEvent=event.type==="checkout.session.async_payment_failed"||event.type==="checkout.session.expired";
  if(!paidEvent&&!failedEvent)return NextResponse.json({received:true,ignored:true});
  const orderId=session?.metadata?.order_id,sessionId=session?.id;
  if(!orderId||!sessionId)return NextResponse.json({error:"Missing order or session reference."},{status:400});
  const paid=paidEvent&&(event.type==="checkout.session.async_payment_succeeded"||session.payment_status==="paid");
  if(paidEvent&&!paid)return NextResponse.json({received:true,awaitingPayment:true});
  const admin=createAdminClient();
  const {data:payment,error:lookupError}=await admin.from("payments").select("id,status,provider_reference,amount,currency,provider_payload").eq("order_id",orderId).eq("provider","stripe").maybeSingle();
  if(lookupError||!payment||payment.provider_reference!==sessionId)return NextResponse.json({error:"Payment session does not match this order."},{status:400});
  if(payment.currency!=="EUR"||session.currency!=="eur"||Number(session.amount_total)!==Math.round(Number(payment.amount)*100)||session.mode!=="payment"||session.metadata?.order_id!==orderId){
   return NextResponse.json({error:"Stripe amount, currency or order metadata mismatch."},{status:400});
  }
  if(payment.status==="succeeded"&&paid){await sendOrderConfirmationEmail(orderId);return NextResponse.json({received:true,duplicate:true});}
  const now=new Date().toISOString();
  const providerPayload={...(payment.provider_payload||{}),checkout_session_id:sessionId,...(typeof session.payment_intent==="string"?{payment_intent_id:session.payment_intent}:{})};
  const {error:paymentError}=await admin.from("payments").update({status:paid?"succeeded":"failed",paid_at:paid?now:null,provider_payload:providerPayload}).eq("id",payment.id);
  if(paymentError)throw paymentError;
  const {error:orderError}=await admin.from("orders").update({status:paid?"paid":"failed",paid_at:paid?now:null,updated_at:now}).eq("id",orderId);
  if(orderError)throw orderError;
  if(paid)await sendOrderConfirmationEmail(orderId);
  return NextResponse.json({received:true});
 }catch(error){
  console.error("Stripe webhook processing failed:",error);
  return NextResponse.json({error:"Webhook processing failed."},{status:500});
 }
}

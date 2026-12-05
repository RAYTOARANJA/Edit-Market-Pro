import { createAdminClient } from "@/lib/supabase/admin";

function escapeHtml(value:string){
 return value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]||char));
}

export async function sendOrderConfirmationEmail(orderId:string):Promise<boolean>{
 const apiKey=process.env.BREVO_API_KEY;
 const senderEmail=process.env.BREVO_SENDER_EMAIL;
 const senderName=process.env.BREVO_SENDER_NAME||"Edit Market Pro";
 const origin=(process.env.NEXT_PUBLIC_SITE_URL|| (process.env.VERCEL_URL?"https://"+process.env.VERCEL_URL:"")).replace(/\/$/,"");
 if(!apiKey||!senderEmail||!origin){
  console.warn("Order confirmation email skipped: Brevo or site URL is not configured.");
  return false;
 }
 const admin=createAdminClient();
 const {data:order,error:orderError}=await admin.from("orders")
  .select("id,order_number,status,total,currency,customer_email,user_id,confirmation_email_sent_at")
  .eq("id",orderId).maybeSingle();
 if(orderError||!order||order.status!=="paid")return false;
 if(order.confirmation_email_sent_at)return true;
 const {data:profile}=await admin.from("profiles").select("full_name,email").eq("id",order.user_id).maybeSingle();
 const recipient=order.customer_email||profile?.email;
 if(!recipient)return false;
 const name=escapeHtml(profile?.full_name||"client");
 const number=escapeHtml(order.order_number);
 const total=escapeHtml(String(order.total)+" "+order.currency);
 const downloadsUrl=origin+"/downloads";
 const receiptUrl=origin+"/api/admin/orders/"+order.id+"/receipt";
 const htmlContent=`<!doctype html><html><body style="margin:0;background:#0b0b10;color:#f5f2f7;font-family:Arial,sans-serif;padding:32px"><div style="max-width:600px;margin:auto;background:#17151d;border:1px solid #ffffff20;border-radius:16px;padding:30px"><h1 style="font-size:24px">Merci pour votre commande !</h1><p>Bonjour ${name},</p><p>Votre paiement a été confirmé.</p><p><strong>Commande :</strong> ${number}<br><strong>Total :</strong> ${total}</p><p style="margin:28px 0"><a href="${downloadsUrl}" style="background:#e86b95;color:#fff;padding:13px 20px;border-radius:24px;text-decoration:none">Accéder à mes téléchargements</a></p><p><a href="${receiptUrl}" style="color:#f3a0ba">Télécharger le reçu PDF</a></p><p style="color:#aaa;font-size:12px">Connectez-vous à votre compte Edit Market Pro pour accéder aux téléchargements et au reçu.</p></div></body></html>`;
 const response=await fetch("https://api.brevo.com/v3/smtp/email",{
  method:"POST",headers:{"accept":"application/json","api-key":apiKey,"content-type":"application/json"},
  body:JSON.stringify({sender:{name:senderName,email:senderEmail},to:[{email:recipient,name:profile?.full_name||recipient}],subject:"Confirmation de votre commande "+order.order_number,htmlContent,textContent:"Votre commande "+order.order_number+" est payée. Téléchargements : "+downloadsUrl+" — Reçu PDF : "+receiptUrl})
 });
 if(!response.ok){
  const detail=await response.text().catch(()=>"");
  console.error("Brevo order confirmation failed:",response.status,detail.slice(0,300));
  return false;
 }
 const {error:updateError}=await admin.from("orders").update({confirmation_email_sent_at:new Date().toISOString()}).eq("id",order.id).is("confirmation_email_sent_at",null);
 if(updateError)console.error("Unable to mark order confirmation email as sent:",updateError.message);
 return !updateError;
}

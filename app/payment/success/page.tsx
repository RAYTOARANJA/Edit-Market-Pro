"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, RefreshCw, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function PaymentSuccessPage() {
  const [orderNumber,setOrderNumber]=useState("");
  const [status,setStatus]=useState("checking");
  const [loading,setLoading]=useState(false);
  const check=async(reference:string)=>{
    if(!reference)return;
    setLoading(true);
    const supabase=createClient();
    const {data,error}=await supabase.from("orders").select("status").eq("order_number",reference).maybeSingle();
    setStatus(error?"unavailable":data?.status||"not-found");
    setLoading(false);
  };
  useEffect(()=>{
    const reference=new URLSearchParams(window.location.search).get("order")||"";
    setOrderNumber(reference);
    if(reference)check(reference);
  },[]);
  return <div className="auth-wrap"><div className="auth-card">
    <span className="eyebrow">PAYMENT CONFIRMATION</span><h1>We are checking your payment.</h1>
    <div className="notice"><CheckCircle2 size={16} style={{display:"inline",marginRight:7}}/>
      {status==="paid"?"Payment confirmed. Your purchased downloads are now available.":status==="pending"||status==="checking"?"The provider is still confirming your payment. This page does not unlock files by itself.":status==="failed"?"The payment was not completed. Please return to checkout.":"Sign in with the account used for this order, then check the status again."}
    </div>
    {orderNumber&&<p className="muted" style={{marginTop:12}}>Order: {orderNumber}</p>}
    <button className="btn btn-secondary" style={{width:"100%",marginTop:16}} disabled={loading} onClick={()=>check(orderNumber)}><RefreshCw size={14}/> {loading?"Checking…":"Check payment status"}</button>
    <Link href="/downloads" className="btn btn-primary" style={{width:"100%",marginTop:12}}><Download size={15}/> My downloads</Link>
    <Link href="/marketplace" className="btn btn-secondary" style={{width:"100%",marginTop:12}}>Back to marketplace</Link>
  </div></div>;
}

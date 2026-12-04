"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";

export default function LoginPage(){
  const [email,setEmail]=useState("");
  const [message,setMessage]=useState("");
  return <div className="auth-wrap"><div className="auth-card"><span className="eyebrow">YOUR CREATIVE SPACE</span><h1>Welcome back.</h1><p>Sign in to access your library, saved assets and account settings.</p><form onSubmit={e=>{e.preventDefault();setMessage("Account authentication will be activated when the Supabase connection is configured.");}}><div className="field"><label>Email address</label><input type="email" required placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="field"><label>Password</label><input type="password" required placeholder="Your password"/></div><button className="btn btn-primary" type="submit">Continue <ArrowRight size={15}/></button></form>{message&&<p className="notice" style={{marginTop:16}}>{message}</p>}<p style={{marginTop:22}}>New to Edit Market Pro? <Link href="/login" style={{color:"#f19a9e"}}>Create an account</Link></p><p style={{fontSize:10}}><LockKeyhole size={12} style={{display:"inline",marginRight:5}}/> Authentication and account security will be connected to Supabase.</p></div></div>;
}
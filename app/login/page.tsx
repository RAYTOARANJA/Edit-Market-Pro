"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [safeNext, setSafeNext] = useState("/dashboard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const candidate = new URLSearchParams(window.location.search).get("next");
    if (candidate && candidate.startsWith("/") && !candidate.startsWith("//")) setSafeNext(candidate);
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      router.replace(safeNext);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "apple" | "azure") {
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + "/auth/callback?next=" + encodeURIComponent(safeNext) }
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Social sign-in is unavailable.");
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setMessage("Enter your email address first, then choose Forgot password.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + "/auth/callback?next=/login"
      });
      if (error) throw error;
      setMessage("If an account exists for this email, a password-reset link has been sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to send the reset email.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-wrap"><div className="auth-card">
    <span className="eyebrow">YOUR CREATIVE SPACE</span><h1>Welcome back.</h1>
    <p>Sign in to access your library, saved assets and account settings.</p>
    <div className="auth-social-actions">
      <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth("google")}>Continue with Google</button>
      <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth("apple")}>Continue with Apple</button>
      <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth("azure")}>Continue with Microsoft</button>
    </div>
    <div className="auth-divider"><span>OR WITH EMAIL</span></div>
    <form onSubmit={signIn}>
      <div className="field"><label>Email address</label><input type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div>
      <div className="field"><label>Password</label><input type="password" autoComplete="current-password" required placeholder="Your password" value={password} onChange={e=>setPassword(e.target.value)}/></div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Please wait..." : "Continue"} <ArrowRight size={15}/></button>
    </form>
    <button type="button" className="auth-text-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>
    {message&&<p className="notice" role="status" style={{marginTop:16}}>{message}</p>}
    <p style={{marginTop:22}}>New to Edit Market Pro? <Link href="/register" style={{color:"#f19a9e"}}>Create an account</Link></p>
    <p style={{fontSize:10}}><LockKeyhole size={12} style={{display:"inline",marginRight:5}}/> Your session is secured by Supabase authentication.</p>
  </div></div>;
}

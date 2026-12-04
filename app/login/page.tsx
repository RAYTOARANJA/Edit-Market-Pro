"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [safeNext, setSafeNext] = useState("/dashboard");
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const candidate = params.get("next");
    if (candidate) {
      try {
        const target = new URL(candidate, window.location.origin);
        if (target.origin === window.location.origin) {
          setSafeNext(target.pathname + target.search + target.hash);
        }
      } catch {
        // Keep the default same-origin destination.
      }
    }
    if (params.get("mode") === "register") setMode("register");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + "/auth/callback?next=/dashboard",
            data: { full_name: fullName.trim(), whatsapp: whatsapp.trim() }
          }
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          setMessage("Your account has been created. Check your email to verify your address before signing in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace(safeNext);
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to continue. Please try again.");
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
    <span className="eyebrow">YOUR CREATIVE SPACE</span>
    <h1>{mode === "login" ? "Welcome back." : "Create your account."}</h1>
    <p>{mode === "login" ? "Sign in to access your library, saved assets and account settings." : "Join Edit Market Pro and keep your creative purchases together."}</p>
    <div className="auth-social-actions">
      <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth("google")}>Continue with Google</button>
      <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth("apple")}>Continue with Apple</button>
      <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth("azure")}>Continue with Microsoft</button>
    </div>
    <div className="auth-divider"><span>OR WITH EMAIL</span></div>
    <form onSubmit={submit}>
      {mode === "register" && <>
        <div className="field"><label>Full name</label><input required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name"/></div>
        <div className="field"><label>WhatsApp number</label><input type="tel" autoComplete="tel" required value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} placeholder="+261 ..."/></div>
      </>}
      <div className="field"><label>Email address</label><input type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div>
      <div className="field"><label>Password</label><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : undefined} required placeholder="Your password" value={password} onChange={e=>setPassword(e.target.value)}/></div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={15}/></button>
    </form>
    {mode === "login" && <button type="button" className="auth-text-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>}
    {message&&<p className="notice" role="status" style={{marginTop:16}}>{message}</p>}
    <p style={{marginTop:22}}>{mode === "login" ? "New to Edit Market Pro?" : "Already have an account?"} <button type="button" className="auth-text-button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
    <p style={{fontSize:10}}><LockKeyhole size={12} style={{display:"inline",marginRight:5}}/> Your session is secured by Supabase authentication.</p>
  </div></div>;
}

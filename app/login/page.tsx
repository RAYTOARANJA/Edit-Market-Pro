"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [safeNext, setSafeNext] = useState("/dashboard");
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;

    const checkExistingSession = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const candidate = params.get("next");
        let destination = "/dashboard";
        if (candidate) {
          try {
            const target = new URL(candidate, window.location.origin);
            if (target.origin === window.location.origin) destination = target.pathname + target.search + target.hash;
          } catch { /* Keep the safe default destination. */ }
        }
        if (params.get("mode") === "register") setMode("register");
        if (params.get("mode") === "reset") setMode("reset");

        const supabase = createClient();
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error || !user) {
          setSafeNext(destination);
          setCheckingSession(false);
          return;
        }

        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
        if (!active) return;
        if (destination === "/dashboard" && user.email?.trim().toLowerCase() === "editmarketpronew@gmail.com" && profile?.role === "admin") {
          destination = "/admin";
        }
        router.replace(destination);
        router.refresh();
      } catch {
        if (active) setCheckingSession(false);
      }
    };

    void checkExistingSession();
    const onPageShow = () => { void checkExistingSession(); };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "reset") {
        if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
        if (password !== confirmPassword) throw new Error("The passwords do not match.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword("");
        setConfirmPassword("");
        setMode("login");
        setMessage("Your password has been updated. You can now sign in.");
      } else if (mode === "register") {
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

  async function oauth() {
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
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
        redirectTo: window.location.origin + "/auth/callback?next=" + encodeURIComponent("/login?mode=reset")
      });
      if (error) throw error;
      setMessage("If an account exists for this email, a password-reset link has been sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to send the reset email.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "login" ? "Welcome back." : mode === "register" ? "Create your account." : "Choose a new password.";
  const description = mode === "login"
    ? "Sign in to access your library, saved assets and account settings."
    : mode === "register"
      ? "Join Edit Market Pro and keep your creative purchases together."
      : "Set a new password for your Edit Market Pro account.";

  if (checkingSession) return <div className="auth-wrap"><div className="auth-card"><p className="notice">Checking your session…</p></div></div>;

  return <div className="auth-wrap"><div className="auth-card">
    <span className="eyebrow">YOUR CREATIVE SPACE</span>
    <h1>{title}</h1>
    <p>{description}</p>
    {mode !== "reset" && <>
      <div className="auth-social-actions">
        <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => oauth()}>Continue with Google</button>
      </div>
      <div className="auth-divider"><span>OR WITH EMAIL</span></div>
    </>}
    <form onSubmit={submit}>
      {mode === "register" && <>
        <div className="field"><label>Full name</label><input required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name"/></div>
        <div className="field"><label>WhatsApp number</label><input type="tel" autoComplete="tel" required value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} placeholder="+261 ..."/></div>
      </>}
      {mode !== "reset" && <div className="field"><label>Email address</label><input type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div>}
      <div className="field"><label>{mode === "reset" ? "New password" : "Password"}</label><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)}/></div>
      {mode === "reset" && <div className="field"><label>Confirm new password</label><input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></div>}
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Update password"} <ArrowRight size={15}/></button>
    </form>
    {mode === "login" && <button type="button" className="auth-text-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>}
    {message&&<p className="notice" role="status" style={{marginTop:16}}>{message}</p>}
    {mode === "reset"
      ? <p style={{marginTop:22}}><button type="button" className="auth-text-button" onClick={()=>{setMode("login");setMessage("");}}>Back to sign in</button></p>
      : <p style={{marginTop:22}}>{mode === "login" ? "New to Edit Market Pro?" : "Already have an account?"} <button type="button" className="auth-text-button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>}
    <p style={{fontSize:10}}><LockKeyhole size={12} style={{display:"inline",marginRight:5}}/> Your session is secured by Supabase authentication.</p>
  </div></div>;
}

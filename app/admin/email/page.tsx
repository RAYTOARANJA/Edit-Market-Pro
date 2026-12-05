"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, Mail, Plus, RefreshCw, Send, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Recipient = { id: string; email: string; full_name: string | null; marketing_email_opt_in: boolean; subscriptions?: { status: string; plans?: { code: string } | null }[] };
type Campaign = { id: string; title: string; subject: string; status: string; total_recipients: number; sent_count: number; failed_count: number; created_at: string };
type RecipientLog = { id: string; email: string; recipient_name: string | null; status: string; error_message: string | null; sent_at: string | null; brevo_message_id: string | null };

const starterBody = "Bonjour {{prenom}},\n\nNous avons une nouveauté à partager avec vous !\n\nDécouvrez les dernières ressources créatives sur Edit Market Pro.\n\nÀ bientôt,\nL’équipe Edit Market Pro";
const escapeHtml = (value: string) => value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

export default function EmailMarketingPage() {
  const [ready, setReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);
  const [recipientLogs, setRecipientLogs] = useState<RecipientLog[]>([]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState(starterBody);
  const [audience, setAudience] = useState("all");
  const [plan, setPlan] = useState("free");
  const [selected, setSelected] = useState<string[]>([]);
  const [accent, setAccent] = useState("#7655e8");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setReady(true); return; }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
    if (profile?.role !== "admin" || auth.user.email?.trim().toLowerCase() !== "editmarketpronew@gmail.com") { setReady(true); return; }
    setAuthorized(true);
    const [people, history] = await Promise.all([
      supabase.from("profiles").select("id,email,full_name,marketing_email_opt_in,subscriptions(status,plans(code))").eq("marketing_email_opt_in", true).order("created_at", { ascending: false }),
      supabase.from("email_campaigns").select("id,title,subject,status,total_recipients,sent_count,failed_count,created_at").order("created_at", { ascending: false }).limit(50)
    ]);
    if (people.error) setNotice("Lecture des destinataires impossible : " + people.error.message);
    else setRecipients((people.data ?? []) as unknown as Recipient[]);
    if (history.error) setNotice("Lecture de l’historique impossible : " + history.error.message);
    else setCampaigns((history.data ?? []) as Campaign[]);
    setReady(true);
  };

  useEffect(() => { load().catch(() => { setNotice("Erreur de chargement."); setReady(true); }); }, []);

  const eligible = useMemo(() => recipients.filter((person) => {
    if (audience === "selected") return selected.includes(person.id);
    const active = (person.subscriptions ?? []).filter((s) => s.status === "active").map((s) => s.plans?.code);
    if (audience !== "plan") return true;
    return plan === "free" ? active.length === 0 : active.includes(plan);
  }), [recipients, audience, plan, selected]);

  const html = useMemo(() => {
    const content = escapeHtml(body).replace(/\{\{prenom\}\}/g, "{{params.prenom}}").replace(/\n/g, "<br>");
    return `<!doctype html><html><body style="margin:0;background:#f3f4f8;padding:32px 12px;font-family:Arial,sans-serif;color:#202033"><div style="max-width:620px;margin:auto;background:#fff;border-radius:18px;overflow:hidden"><div style="padding:28px 32px;background:${accent};color:#fff;font-size:20px;font-weight:700">Edit Market Pro</div><div style="padding:32px"><h1 style="font-size:24px;margin:0 0 22px;color:#171727">${escapeHtml(title || subject || "Actualités Edit Market Pro")}</h1><div style="font-size:15px;line-height:1.8">${content}</div><hr style="border:0;border-top:1px solid #eee;margin:28px 0"><p style="font-size:12px;color:#777">Vous recevez cet email car vous avez accepté les communications de Edit Market Pro. Vous pouvez modifier vos préférences depuis votre compte.</p></div></div></body></html>`;
  }, [body, title, subject, accent]);

  const createDraft = async () => {
    if (!title.trim() || !subject.trim() || !body.trim()) { setNotice("Ajoute un nom de campagne, un objet et un contenu."); return; }
    if (audience === "selected" && selected.length === 0) { setNotice("Sélectionne au moins un destinataire."); return; }
    setBusy(true); setNotice("");
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("email_campaigns").insert({
      title: title.trim(), subject: subject.trim(), html_content: html, text_content: body,
      audience_type: audience, plan_code: audience === "plan" ? plan : null,
      selected_user_ids: audience === "selected" ? selected : [], created_by: auth.user?.id, status: "draft"
    }).select("id").single();
    setBusy(false);
    if (error) { setNotice("Impossible d’enregistrer : " + error.message); return; }
    setNotice("Brouillon enregistré. Tu peux maintenant l’envoyer.");
    await load();
    setCampaigns((rows) => rows);
    return data.id as string;
  };

  const showCampaignLogs = async (campaignId: string) => {
    if (expandedCampaign === campaignId) { setExpandedCampaign(null); return; }
    const supabase = createClient();
    const { data, error } = await supabase.from("email_campaign_recipients").select("id,email,recipient_name,status,error_message,sent_at,brevo_message_id").eq("campaign_id", campaignId).order("created_at", { ascending: true } );
    if (error) { setNotice("Impossible de charger les détails : " + error.message); return; }
    setRecipientLogs((data ?? []) as RecipientLog[] );
    setExpandedCampaign(campaignId);
  };

  const sendCampaign = async (campaignId: string) => {
    if (!window.confirm("Confirmer l’envoi de cette campagne aux destinataires ayant accepté les emails marketing ?")) return;
    setBusy(true); setNotice("Envoi en cours… Ne ferme pas cette page.");
    const supabase = createClient();
    const { data, error } = await supabase.functions.invoke("send-email-campaign", { body: { campaignId } });
    setBusy(false);
    if (error) { setNotice("Erreur d’envoi : " + error.message); return; }
    if (data?.error) { setNotice(data.error); await load(); return; }
    setNotice(`Envoi terminé : ${data.sent} envoyé(s), ${data.failed} échec(s), sur ${data.total} destinataire(s).`);
    await load();
  };

  const saveAndSend = async () => {
    const id = await createDraft();
    if (id) await sendCampaign(id);
  };

  if (!ready) return <div className="dashboard-wrap"><p className="notice">Chargement…</p></div>;
  if (!authorized) return <div className="dashboard-wrap"><p className="notice">Accès administrateur refusé.</p></div>;

  return <div className="dashboard-wrap"><div className="dashboard-grid">
    <aside className="dashboard-nav"><Link href="/admin"><ArrowLeft size={15}/> Administration</Link><a className="active" href="#compose"><Mail size={15}/> Email Marketing</a><a href="#history"><RefreshCw size={15}/> Historique</a></aside>
    <section className="dashboard-main">
      <span className="eyebrow">EMAIL MARKETING</span><h1>Campagnes email.</h1>
      <p className="muted">Rédige, prévisualise, cible et envoie tes campagnes avec Brevo.</p>
      <div className="stat-grid"><div className="stat-card"><small>Destinataires autorisés</small><strong>{recipients.length}</strong></div><div className="stat-card"><small>Campagnes enregistrées</small><strong>{campaigns.length}</strong></div><div className="stat-card"><small>Audience estimée</small><strong>{eligible.length}</strong></div></div>
      <div id="compose" className="section-head"><div><h2 style={{fontSize:22}}>Créer une campagne</h2><p>Les emails marketing sont envoyés uniquement aux clients ayant donné leur accord.</p></div></div>
      <div className="admin-form">
        <div className="field"><label>Nom interne de la campagne</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Nouvelle collection décembre"/></div>
        <div className="field"><label>Objet de l’email</label><input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Découvrez nos nouveautés"/></div>
        <div className="field"><label>Couleur principale</label><input type="color" value={accent} onChange={e=>setAccent(e.target.value)} style={{height:44}}/></div>
        <div className="field"><label>Destinataires</label><select value={audience} onChange={e=>setAudience(e.target.value)}><option value="all">Tous les clients autorisés</option><option value="plan">Par abonnement</option><option value="selected">Sélection individuelle</option></select></div>
        {audience==="plan"&&<div className="field"><label>Abonnement</label><select value={plan} onChange={e=>setPlan(e.target.value)}><option value="free">Free</option><option value="pro">Pro</option><option value="pro_plus">Pro+</option><option value="elite">Elite</option></select></div>}
        {audience==="selected"&&<div className="field full"><label>Choisir les clients ({selected.length} sélectionné(s))</label><div style={{maxHeight:240,overflowY:"auto",display:"grid",gap:8}}>{recipients.map(p=><label key={p.id} style={{display:"flex",alignItems:"center",gap:10}}><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,p.id]:old.filter(id=>id!==p.id))}/><span>{p.full_name||"Client"} · {p.email}</span></label>)}</div></div>}
        <div className="field full"><label>Contenu de l’email</label><textarea rows={12} value={body} onChange={e=>setBody(e.target.value)} placeholder="Écris ton message ici…"/><small>Utilise {"{{prenom}}"} pour saluer le client par son prénom. Les retours à la ligne sont conservés.</small></div>
        <div className="field full" style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="btn btn-secondary" type="button" onClick={()=>setPreview(v=>!v)}><Eye size={15}/>{preview?"Masquer l’aperçu":"Prévisualiser"}</button><button className="btn btn-secondary" type="button" disabled={busy} onClick={createDraft}><Plus size={15}/>Enregistrer brouillon</button><button className="btn btn-primary" type="button" disabled={busy||eligible.length===0} onClick={saveAndSend}><Send size={15}/>{busy?"En cours…":"Enregistrer et envoyer"}</button></div>
      </div>
      {preview&&<div className="stat-card" style={{marginTop:18}}><h3>Aperçu de l’email</h3><iframe title="Aperçu de l’email" srcDoc={html.replace(/\{\{params\.prenom\}\}/g, "ami(e)") } sandbox="" style={{width:"100%",height:560,border:0,background:"#f3f4f8",borderRadius:12}}/></div>}
      <div id="history" className="section-head" style={{marginTop:42}}><div><h2 style={{fontSize:22}}>Historique des campagnes</h2><p>État des envois et résultats enregistrés.</p></div><button className="btn btn-secondary" type="button" onClick={()=>load()}><RefreshCw size={14}/> Actualiser</button></div>
      {campaigns.length===0?<p className="muted">Aucune campagne pour le moment.</p>:campaigns.map(c=><div className="stat-card" key={c.id} style={{marginTop:10,display:"flex",justifyContent:"space-between",alignItems:"center",gap:14,flexWrap:"wrap"}}><div><strong>{c.title}</strong><small style={{display:"block"}}>{c.subject} · {new Date(c.created_at).toLocaleString("fr-FR")}</small><small>{c.sent_count} envoyé(s) · {c.failed_count} échec(s) · {c.total_recipients} destinataire(s)</small></div><div style={{display:"flex",alignItems:"center",gap:8}}><span className="badge">{c.status}</span><button className="btn btn-secondary" type="button" onClick={()=>showCampaignLogs(c.id)}><Users size={14}/> Détails</button>{c.status==="draft"&&<button className="btn btn-primary" type="button" disabled={busy} onClick={()=>sendCampaign(c.id)}><Send size={14}/> Envoyer</button>}</div>{expandedCampaign===c.id&&<div style={{width:"100%",display:"grid",gap:8,marginTop:12}}>{recipientLogs.length===0?<small>Aucun détail de destinataire enregistré.</small>:recipientLogs.map(log=><div key={log.id} style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",borderTop:"1px solid var(--line, #ddd)",paddingTop:8}}><span><strong>{log.recipient_name||"Client"}</strong><small style={{display:"block"}}>{log.email}</small>{log.error_message&&<small style={{display:"block",color:"#c44"}}>{log.error_message}</small>}</span><small>{log.status}{log.sent_at?" · "+new Date(log.sent_at).toLocaleString("fr-FR"):""}</small></div>)}</div>}</div>)}
      <p className="notice" role="status" style={{marginTop:18}}>{notice||"Prêt."}</p>
      <p className="muted" style={{marginTop:10,fontSize:12}}>Les statistiques de livraison/ouverture détaillées nécessitent ensuite l’ajout du webhook Brevo. L’historique ci-dessus suit déjà les envois acceptés et les échecs API.</p>
    </section>
  </div></div>;
}

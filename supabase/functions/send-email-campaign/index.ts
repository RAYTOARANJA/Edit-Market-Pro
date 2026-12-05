// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

function cleanHtml(input: string) {
  return input
    .replace(/<\s*(script|iframe|object|embed|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '$1="#"');
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const brevoKey = Deno.env.get("BREVO_API_KEY");
    const senderEmail = Deno.env.get("BREVO_SENDER_EMAIL") ?? "editmarketpronew@gmail.com";
    const adminEmail = Deno.env.get("ADMIN_EMAIL")?.trim().toLowerCase();
    const senderName = Deno.env.get("BREVO_SENDER_NAME") ?? "Edit Market Pro";
    if (!supabaseUrl || !anonKey || !serviceKey || !brevoKey || !adminEmail) {
      return json({ error: "Configuration manquante : secrets Supabase ou BREVO_API_KEY." }, 500);
    }

    const token = authHeader.slice(7);
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Session invalide." }, 401);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: profile } = await admin.from("profiles").select("role").eq("id", authData.user.id).maybeSingle();
    if (profile?.role !== "admin" || authData.user.email?.trim().toLowerCase() !== adminEmail) {
      return json({ error: "Accès administrateur refusé." }, 403);
    }

    const { campaignId } = await req.json();
    if (typeof campaignId !== "string") return json({ error: "campaignId requis." }, 400);

    const { data: campaign, error: campaignError } = await admin
      .from("email_campaigns")
      .select("*")
      .eq("id", campaignId)
      .maybeSingle();
    if (campaignError || !campaign) return json({ error: "Campagne introuvable." }, 404);
    if (campaign.status !== "draft") return json({ error: "Cette campagne a déjà été traitée." }, 409);

    await admin.from("email_campaigns").update({ status: "sending", updated_at: new Date().toISOString() }).eq("id", campaignId);

    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id,email,full_name,marketing_email_opt_in,subscriptions(status,plans(code))")
      .eq("marketing_email_opt_in", true);
    if (profilesError) throw new Error("Lecture des destinataires impossible : " + profilesError.message);

    const selected = new Set<string>((campaign.selected_user_ids ?? []) as string[]);
    const eligible = (profiles ?? []).filter((p: any) => {
      if (!p.email || !p.marketing_email_opt_in) return false;
      if (campaign.audience_type === "selected" && !selected.has(p.id)) return false;
      const activePlans = (p.subscriptions ?? []).filter((s: any) => s.status === "active").map((s: any) => s.plans?.code).filter(Boolean);
      if (campaign.audience_type === "plan") {
        if (campaign.plan_code === "free") return activePlans.length === 0;
        return activePlans.includes(campaign.plan_code);
      }
      return true;
    });

    if (!eligible.length) {
      await admin.from("email_campaigns").update({ status: "failed", total_recipients: 0, failed_count: 0, updated_at: new Date().toISOString() }).eq("id", campaignId);
      return json({ error: "Aucun destinataire avec consentement email pour cette audience.", total: 0 }, 400);
    }

    const rows = eligible.map((p: any) => ({
      campaign_id: campaignId,
      user_id: p.id,
      email: p.email,
      recipient_name: p.full_name ?? null,
      status: "queued",
    }));
    const { error: insertError } = await admin.from("email_campaign_recipients").upsert(rows, { onConflict: "campaign_id,email", ignoreDuplicates: true });
    if (insertError) throw new Error("Création du journal impossible : " + insertError.message);

    const htmlContent = cleanHtml(String(campaign.html_content ?? ""));
    const textContent = String(campaign.text_content ?? "");
    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let start = 0; start < eligible.length; start += 50) {
      const batch = eligible.slice(start, start + 50);
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "accept": "application/json", "api-key": brevoKey, "content-type": "application/json" },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          subject: campaign.subject,
          htmlContent,
          ...(textContent ? { textContent } : {}),
          tags: ["edit-market-pro", "campaign-" + campaignId],
          messageVersions: batch.map((p: any) => ({
            to: [{ email: p.email, name: p.full_name ?? p.email }],
            subject: campaign.subject,
            htmlContent,
            ...(textContent ? { textContent } : {}),
            params: { prenom: String(p.full_name ?? "ami(e)").split(" ")[0] },
          })),
        }),
      });

      const result = await response.json().catch(() => ({}));
      const ids: string[] = Array.isArray(result.messageIds) ? result.messageIds : [];
      if (!response.ok) {
        const message = String(result.message ?? result.code ?? "Brevo a refusé le lot.").slice(0, 500);
        failed += batch.length;
        errors.push(message);
        await admin.from("email_campaign_recipients").update({ status: "failed", error_message: message }).eq("campaign_id", campaignId).in("email", batch.map((p: any) => p.email));
      } else {
        for (let i = 0; i < batch.length; i++) {
          const recipient = batch[i];
          const messageId = ids[i] ?? null;
          await admin.from("email_campaign_recipients").update({
            status: "sent",
            brevo_message_id: messageId,
            sent_at: new Date().toISOString(),
            error_message: null,
          }).eq("campaign_id", campaignId).eq("email", recipient.email);
        }
        sent += batch.length;
      }
    }

    const status = sent === eligible.length ? "sent" : sent > 0 ? "partial" : "failed";
    await admin.from("email_campaigns").update({
      status,
      total_recipients: eligible.length,
      sent_count: sent,
      failed_count: failed,
      sent_at: sent > 0 ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq("id", campaignId);

    return json({ success: sent > 0, campaignId, total: eligible.length, sent, failed, errors });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Erreur interne." }, 500);
  }
});

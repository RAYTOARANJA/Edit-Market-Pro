import { createClient } from "@/lib/supabase/server";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "editmarketpronew@gmail.com").trim().toLowerCase();

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function isCurrentUserAdmin() {
  const user = await getCurrentUser();
  if (!user?.email || user.email.trim().toLowerCase() !== ADMIN_EMAIL || !user.email_confirmed_at) return false;
  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return !error && profile?.role === "admin";
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user?.email || user.email.trim().toLowerCase() !== ADMIN_EMAIL || !user.email_confirmed_at) {
    throw new Error("FORBIDDEN: administrator access required");
  }
  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error || profile?.role !== "admin") {
    throw new Error("FORBIDDEN: administrator access required");
  }
  return user;
}

import { createClient } from "@/lib/supabase/server";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "editmarketpronew@gmail.com").toLowerCase();

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function isCurrentUserAdmin() {
  const user = await getCurrentUser();
  return Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !user.email || user.email.toLowerCase() !== ADMIN_EMAIL) {
    throw new Error("FORBIDDEN: administrator access required");
  }
  return user;
}

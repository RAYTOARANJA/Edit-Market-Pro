export async function cancelPreviousMemberships(admin: any, userId: string, exceptId: string | null) {
  let query = admin.from("subscriptions").select("id,provider,provider_subscription_id")
    .eq("user_id", userId).eq("status", "active");
  if (exceptId) query = query.neq("id", exceptId);
  const { data: previous, error } = await query;
  if (error) throw error;
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  for (const row of previous || []) {
    if (row.provider === "stripe" && row.provider_subscription_id) {
      if (!stripeSecret) throw new Error("Stripe is not configured to stop the previous recurring membership.");
      const response = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(row.provider_subscription_id), {
        method: "DELETE",
        headers: { Authorization: "Bearer " + stripeSecret },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Could not stop the previous Stripe membership.");
    }
    const { error: updateError } = await admin.from("subscriptions").update({
      status: row.provider === "stripe" && row.provider_subscription_id ? "cancelled" : "expired",
      cancel_at_period_end: false,
      updated_at: new Date().toISOString(),
    }).eq("id", row.id);
    if (updateError) throw updateError;
  }
}

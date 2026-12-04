import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PlanCheckoutButton from "@/components/plan-checkout-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Membership & Pricing | Edit Market Pro" };

export default async function PricingPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("plans").select("id,code,name,description,price_eur,price_mga,billing_interval,features").eq("is_active",true).order("sort_order");
  const plans = data || [];
  return <div className="section" style={{padding:"70px 5.5% 100px"}}>
    <div className="page-intro" style={{padding:"0 0 30px"}}><span className="eyebrow">MEMBERSHIP</span><h1>Choose your creative access.</h1><p>Compare the available membership plans. Prices are loaded directly from Edit Market Pro. Pay in EUR with Stripe or in MGA with PAPI.</p></div>
    {plans.length ? <div className="page-grid">{plans.map(plan=><article className="price-card stat-card" key={plan.id} style={{padding:24}}>
      <span className="eyebrow">{plan.code}</span><h2>{plan.name}</h2><p>{plan.description || "Access designed for your creative workflow."}</p>
      <strong style={{fontSize:26}}>€{Number(plan.price_eur).toFixed(2)}</strong><small style={{display:"block"}}>{new Intl.NumberFormat("fr-FR").format(Number(plan.price_mga))} Ar · {plan.billing_interval}</small>
      {Array.isArray(plan.features) && <ul>{plan.features.map((feature:string)=><li key={feature}>{feature}</li>)}</ul>}
      <PlanCheckoutButton planCode={plan.code} free={plan.code==="free"}/>
    </article>)}</div> : <div className="notice">Les forfaits sont temporairement indisponibles.</div>}
  </div>;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order History | Edit Market Pro" };

export default async function OrdersPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/orders");
  const { data: orders, error } = await supabase.from("orders")
    .select("id,order_number,status,currency,total,created_at,paid_at,order_items(product_title,quantity,unit_price,currency),payments(provider,status)")
    .eq("user_id", auth.user.id).order("created_at",{ascending:false});
  return <div className="section" style={{maxWidth:1000,margin:"0 auto",padding:"70px 5.5% 100px"}}>
    <div className="page-intro" style={{padding:"0 0 30px"}}><span className="eyebrow">YOUR ACCOUNT</span><h1>Order history.</h1><p>Review your orders and their latest recorded status.</p></div>
    {error ? <div className="notice">Unable to load your orders. Please try again later.</div> : orders?.length ? <div style={{display:"grid",gap:14}}>
      {orders.map(order=><article className="stat-card" key={order.id} style={{padding:22}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{order.order_number}</strong><small style={{display:"block"}}>{new Date(order.created_at).toLocaleDateString("fr-FR")}</small></div><strong>{Number(order.total).toLocaleString("fr-FR")} {order.currency}</strong></div>
        <p style={{margin:"12px 0"}}>Status: <strong>{order.status}</strong></p>
        {(order.order_items||[]).map((item:any,index:number)=><p key={index} style={{fontSize:13}}>{item.product_title} × {item.quantity}</p>)}
        <small>{(order.payments||[]).map((payment:any)=>payment.provider+" · "+payment.status).join(" / ")}</small>
        {order.status==="paid" && <div style={{marginTop:14,display:"flex",gap:10,flexWrap:"wrap"}}><Link className="btn btn-secondary" href={`/api/admin/orders/${order.id}/receipt`} prefetch={false}>Télécharger le reçu</Link><Link className="btn btn-secondary" href="/downloads">View available downloads</Link></div>}
      </article>)}
    </div> : <div className="notice">You do not have any orders yet. <Link href="/marketplace">Explore the marketplace</Link>.</div>}
  </div>;
}

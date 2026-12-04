import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";

export default function PaymentFailurePage() {
  return <div className="auth-wrap"><div className="auth-card">
    <span className="eyebrow">PAYMENT NOT COMPLETED</span><h1>Your payment was not confirmed.</h1>
    <div className="notice"><AlertCircle size={16} style={{display:"inline",marginRight:7}}/> No download access has been granted. You can return to the marketplace and try again.</div>
    <Link href="/marketplace" className="btn btn-primary" style={{width:"100%",marginTop:22}}><ArrowLeft size={15}/> Return to marketplace</Link>
  </div></div>;
}

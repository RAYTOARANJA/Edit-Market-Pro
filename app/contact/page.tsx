import ContentPage from "@/components/content-page";
import Link from "next/link";

export const metadata = { title: "Contact & Support | Edit Market Pro" };

export default function ContactPage() {
  return <ContentPage eyebrow="WE ARE HERE TO HELP" title="Contact & Support" description="Need help with an account, a product, or an existing order? Contact the support team and include the details needed to identify your request." sections={[
    { title: "Customer support", body: "Email: editmarketpronew@gmail.com. Please contact us from the email address associated with your Edit Market Pro account whenever possible." },
    { title: "What to include", body: "To help us investigate efficiently, include:", bullets: ["Your account email address", "The product name or order number", "A short description of the issue", "A screenshot only when it helps explain the problem"] },
    { title: "Response and account security", body: "Never send your password, one-time verification codes, or payment card details by email. Support will never need your password." }
  ]} action={{label:"Email customer support",href:"mailto:editmarketpronew@gmail.com?subject=Edit%20Market%20Pro%20Support"}} />;
}

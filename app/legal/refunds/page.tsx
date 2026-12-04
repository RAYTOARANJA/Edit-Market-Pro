import ContentPage from "@/components/content-page";

export const metadata = { title: "Refund Policy | Edit Market Pro" };

export default function RefundsPage() {
  return <ContentPage eyebrow="LEGAL" title="Refund & Cancellation Policy" description="Please review the product details and compatibility before purchasing a digital asset." sections={[
    { title: "Before purchase", body: "Digital products may be delivered immediately after payment confirmation. Check the product description, file formats and compatibility before placing an order." },
    { title: "Problems with an order", body: "If you are charged but your order remains pending, or if a download is broken, missing or materially different from its description, contact support with your order number so the issue can be investigated." },
    { title: "Refund assessment", body: "Refund requests are reviewed individually in light of the order status, delivery record, applicable consumer-protection rules and the specific circumstances. This page does not remove any mandatory rights available under applicable law." },
    { title: "Contact", body: "Send refund or cancellation requests to editmarketpronew@gmail.com and include your order number." }
  ]} />;
}

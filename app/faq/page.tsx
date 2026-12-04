import ContentPage from "@/components/content-page";

export const metadata = { title: "Help Center & FAQ | Edit Market Pro" };

export default function FAQPage() {
  return <ContentPage eyebrow="HELP CENTER" title="Frequently asked questions." description="Quick answers about accounts, digital products, orders and downloads." sections={[
    { title: "How do I buy a product?", body: "Open a product page, review its description, compatibility and price, then continue to checkout. Payment methods will be available according to the supported payment configuration." },
    { title: "Where can I find my purchases?", body: "Sign in and open your customer dashboard. Verified purchases appear in your library and eligible files appear on the Downloads page." },
    { title: "Why is my download unavailable?", body: "Downloads remain locked until the platform receives and verifies a successful payment confirmation. If your payment was completed but access is still locked, contact support with your order number." },
    { title: "Can I change my account details?", body: "You can update your profile name and WhatsApp contact number from your customer account when those settings are available." },
    { title: "How do I get help?", body: "Email editmarketpronew@gmail.com with your account email, product name and order number if applicable." }
  ]} action={{label:"Contact support",href:"/contact"}} />;
}

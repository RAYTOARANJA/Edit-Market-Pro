import ContentPage from "@/components/content-page";

export const metadata = { title: "Privacy Policy | Edit Market Pro" };

export default function PrivacyPage() {
  return <ContentPage eyebrow="LEGAL" title="Privacy Policy" description="A summary of the account and marketplace information used to operate Edit Market Pro." sections={[
    { title: "Information you provide", body: "The platform may process your name, email address, WhatsApp number, country, preferred currency and information you submit when contacting support." },
    { title: "Account, order and security data", body: "The platform processes account identifiers, product preferences, wishlist entries, order records, download records and security/session information needed to provide marketplace services." },
    { title: "Service providers", body: "Supabase is used for authentication, database and file storage services. Payment providers may receive information required to process a transaction when payment integrations are enabled." },
    { title: "Your requests", body: "For questions or privacy requests, contact editmarketpronew@gmail.com. Do not email passwords or payment card details." }
  ]} />;
}

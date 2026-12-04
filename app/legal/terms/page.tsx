import ContentPage from "@/components/content-page";

export const metadata = { title: "Terms of Service | Edit Market Pro" };

export default function TermsPage() {
  return <ContentPage eyebrow="LEGAL" title="Terms of Service" description="These terms explain the basic rules for using the Edit Market Pro website and marketplace." sections={[
    { title: "Using the marketplace", body: "You must provide accurate account information, keep your login credentials secure and use the marketplace lawfully. You are responsible for activity carried out through your account." },
    { title: "Digital products", body: "Product descriptions, formats, compatibility and included files are shown on the relevant product page. Review these details before placing an order. Product access is provided digitally." },
    { title: "Account access", body: "We may restrict access where we reasonably suspect fraud, abuse, unauthorized access or a breach of these terms. Contact support if you believe an account restriction is incorrect." },
    { title: "Contact", body: "Questions about these terms can be sent to editmarketpronew@gmail.com." }
  ]} />;
}

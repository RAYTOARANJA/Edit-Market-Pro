import ContentPage from "@/components/content-page";

export const metadata = { title: "Digital Product License | Edit Market Pro" };

export default function LicensePage() {
  return <ContentPage eyebrow="DIGITAL PRODUCT USAGE" title="License & Usage" description="Read the usage guidance that applies to digital assets purchased through Edit Market Pro. Always check the specific license supplied with each product." sections={[
    { title: "Personal and commercial use", body: "The permitted use depends on the license attached to the individual product. A purchase does not automatically grant unrestricted redistribution or resale rights." },
    { title: "Not permitted without explicit permission", body: "Unless the product license expressly allows it, do not resell, redistribute, re-upload, share source files, or make the original asset available as a standalone download." },
    { title: "Third-party software and assets", body: "You are responsible for having the required software, plugins, fonts and licenses to use a product. Compatibility information is provided on each product page when available." },
    { title: "Questions about a license", body: "If a product's license is unclear, contact editmarketpronew@gmail.com before using it in a project." }
  ]} action={{label:"Contact support",href:"/contact"}} />;
}

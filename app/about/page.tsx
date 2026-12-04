import ContentPage from "@/components/content-page";

export const metadata = { title: "About Edit Market Pro" };

export default function AboutPage() {
  return <ContentPage eyebrow="ABOUT EDIT MARKET PRO" title="Creative tools for people who make." description="A digital marketplace built to help editors, filmmakers, designers and creators find useful resources for their next project." sections={[
    { title: "Our mission", body: "Edit Market Pro brings creative digital assets together in one organized marketplace, making it easier to discover resources that support real production workflows." },
    { title: "A focused creative library", body: "Explore templates, motion graphics, footage, music, sound effects, graphics, plugins, courses and curated bundles for supported creative software." },
    { title: "Simple digital delivery", body: "Products are delivered digitally. Access to paid downloads is enabled only after the order has been verified by the platform." }
  ]} action={{label:"Explore the marketplace",href:"/marketplace"}} />;
}

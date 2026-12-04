import ContentPage from "@/components/content-page";

export const metadata = { title: "Cookies & Session Policy | Edit Market Pro" };

export default function CookiesPage() {
  return <ContentPage eyebrow="LEGAL" title="Cookies & Sessions" description="Edit Market Pro uses browser storage and authentication cookies to keep essential site features working." sections={[
    { title: "Essential authentication", body: "Supabase authentication uses session cookies so that signed-in customers and the administrator can access protected pages securely." },
    { title: "Preferences", body: "The site may store your selected display currency and language in local browser storage so those preferences can be restored on your next visit." },
    { title: "Managing preferences", body: "You can clear site data from your browser settings. Clearing authentication cookies may sign you out and remove saved local preferences." }
  ]} />;
}

import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Edit Market Pro — Premium Creative Assets",
  description: "Explore premium video templates, motion graphics, footage, music, sound effects and creative tools for your next project."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body><SiteHeader/><main>{children}</main><SiteFooter/></body></html>;
}

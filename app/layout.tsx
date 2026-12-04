import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site-shell";
import { getStorefrontSettings } from "@/lib/catalog-db";

export const metadata: Metadata = {
  title: "Edit Market Pro — Premium Creative Assets",
  description: "Explore premium video templates, motion graphics, footage, music, sound effects and creative tools for your next project."
};

function fontCss(settings: Awaited<ReturnType<typeof getStorefrontSettings>>) {
  const fonts = (settings.customFonts || []).filter((font) => {
    try { return new URL(font.url).protocol === "https:" && /^[a-zA-Z0-9 _-]{1,60}$/.test(font.name); }
    catch { return false; }
  });
  const faces = fonts.map((font) => {
    const format = font.format === "ttf" ? "truetype" : font.format === "otf" ? "opentype" : font.format;
    return "@font-face{font-family:" + JSON.stringify(font.name) + ";src:url(" + JSON.stringify(font.url) + ") format(" + JSON.stringify(format) + ");font-display:swap}";
  }).join("");
  const heading = /^[a-zA-Z0-9 _-]{1,60}$/.test(settings.headingFont || "") ? settings.headingFont : "Manrope";
  const body = /^[a-zA-Z0-9 _-]{1,60}$/.test(settings.bodyFont || "") ? settings.bodyFont : "DM Sans";
  return faces + ":root{--emp-heading-font:" + JSON.stringify(heading) + ";--emp-body-font:" + JSON.stringify(body) + "}";
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getStorefrontSettings();
  return <html lang="fr"><head><style dangerouslySetInnerHTML={{ __html: fontCss(settings) }} /></head><body><SiteHeader/><main>{children}</main><SiteFooter/></body></html>;
}

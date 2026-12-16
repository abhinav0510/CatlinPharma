import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { cache } from "react";
import { fetchFromServer, siteUrl } from "../utils/server";
import { themeStyle } from "../utils/theme";

const getSettings = cache(() => fetchFromServer("/api/settings", {}));

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

export async function generateMetadata() {
  const settings = await getSettings();
  const name = settings.site_name || "Pharmaceuticals";
  const description = settings.about_text || `${name}: products, dealer network and company information.`;
  return {
    metadataBase: new URL(siteUrl),
    title: name,
    description,
    icons: settings.logo_url || "/icon.svg",
    openGraph: { title: name, description, type: "website", images: settings.logo_url ? [settings.logo_url] : [] },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getSettings();
  return (
    <html
      lang="en"
      style={themeStyle(settings)}
      className={`${inter.variable} ${manrope.variable} h-full antialiased`}
    >
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-on-surface">
        {children}
      </body>
    </html>
  );
}

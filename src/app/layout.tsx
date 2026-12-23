import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import "./category.css";
import "./catalog-first.css";
import "./motion.css";
import "./extras.css";

// Self-hosted at build time (CSP font-src 'self'); both have Cyrillic for the Russian UI.
const serif = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = Manrope({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Astron — Digital Invitations", template: "%s | Astron" },
  description: "Create beautiful digital invitations for weddings, birthdays and special celebrations.",
  applicationName: "Astron Digital Invitations",
  openGraph: {
    type: "website",
    siteName: "Astron",
    title: "Astron — Digital Invitations",
    description: "Choose a design, personalize it step by step, and share your invitation."
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f8f7f2" };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="ru" className={`${serif.variable} ${sans.variable}`}><body>{children}</body></html>;
}

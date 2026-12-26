import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import "./category.css";
import "./catalog-first.css";
import "./motion.css";
import "./templates.css";
import "./templates-botanical.css";
import "./templates-nikoh.css";
import "./templates-cloudlet.css";
import "./templates-balloons.css";
import "./templates-lullaby.css";
import "./templates-teddy.css";
import "./templates-archa.css";
import "./templates-heritage.css";
import "./templates-night.css";
import "./templates-minimal.css";
import "./templates-summit.css";
import "./templates-campus.css";
import "./templates-confetti.css";
import "./templates-editorial.css";
import "./templates-atlas.css";
import "./templates-frost.css";
import "./templates-cake.css";
import "./templates-neon.css";
import "./templates-carnival.css";
import "./templates-bowtie.css";
import "./templates-fireworks.css";
import "./templates-snowglobe.css";
import "./telegram.css";
import "./mobile.css";
import { templateFontVariables } from "./template-fonts";
import TelegramBridge from "@/components/telegram/TelegramBridge";

// Self-hosted at build time (CSP font-src 'self'); both have Cyrillic for the Russian UI.
// Manrope is the variable font (200–800): the templates use 200, 300 and 800 as well.
const serif = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-sans", display: "swap" });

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
  return <html lang="ru" className={`${serif.variable} ${sans.variable} ${templateFontVariables}`}><body>{children}<TelegramBridge /></body></html>;
}

import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://leads.vergeo.company"
  ),
  title: {
    default: "Convergeo Lead Portal",
    template: "%s · Convergeo",
  },
  description:
    "What we know about your business — Convergeo's Lead Intelligence Engine, built for Zambian companies.",
  applicationName: "Convergeo Lead Portal",
  authors: [{ name: "Convergeo", url: "https://vergeo.company" }],
  keywords: [
    "Convergeo",
    "Lead Intelligence",
    "Zambia",
    "Lusaka",
    "WhatsApp automation",
    "Vergeo",
  ],
  openGraph: {
    type: "website",
    siteName: "Convergeo Lead Portal",
    title: "Convergeo Lead Portal",
    description:
      "What we know about your business — and what we'd build for you.",
  },
  twitter: { card: "summary_large_image", title: "Convergeo Lead Portal" },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0d" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Convergeo Lead Portal",
  description: "What we know about your business — Convergeo's Lead Intelligence Engine",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

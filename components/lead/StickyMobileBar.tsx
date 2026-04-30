"use client";

import { Calendar, Download } from "lucide-react";
import dynamic from "next/dynamic";
import { ButtonLink } from "@/components/ui/Button";
import type { Lead } from "@/lib/supabase";

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((m) => m.PDFDownloadLink),
  { ssr: false, loading: () => null }
);
const LeadProfilePdf = dynamic(
  () => import("@/components/pdf/LeadProfilePdf").then((m) => m.LeadProfilePdf),
  { ssr: false }
);

export function StickyMobileBar({ lead }: { lead: Lead }) {
  const calendlyHref =
    process.env.NEXT_PUBLIC_CALENDLY_URL ||
    `mailto:convergeozambia@gmail.com?subject=${encodeURIComponent(
      `Schedule a call · ${lead.trading_name || lead.company_name || ""}`
    )}`;

  const filename = `convergeo-${(lead.trading_name || lead.company_name || "profile")
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}.pdf`;

  return (
    <div
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-canvas/95 backdrop-blur border-t border-line"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex gap-2 p-3">
        <ButtonLink href={calendlyHref} className="flex-1" size="md" variant="primary">
          <Calendar className="h-4 w-4" />
          Schedule call
        </ButtonLink>
        <PDFDownloadLink
          document={<LeadProfilePdf lead={lead} />}
          fileName={filename}
          className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium rounded-lg bg-surface text-ink border border-strong hover:bg-elevated transition-colors"
          style={{ textDecoration: "none" }}
        >
          {({ loading }) => (
            <>
              <Download className="h-4 w-4" />
              {loading ? "Preparing…" : "PDF"}
            </>
          )}
        </PDFDownloadLink>
      </div>
    </div>
  );
}

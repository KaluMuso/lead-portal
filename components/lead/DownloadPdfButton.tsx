"use client";

import dynamic from "next/dynamic";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Lead } from "@/lib/supabase";

/**
 * @react-pdf/renderer is a heavy client-only bundle. Loading it lazily keeps
 * the lead page LCP fast — the PDF library only fires when the user clicks.
 */
const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((m) => m.PDFDownloadLink),
  { ssr: false, loading: () => null }
);

const LeadProfilePdf = dynamic(
  () => import("@/components/pdf/LeadProfilePdf").then((m) => m.LeadProfilePdf),
  { ssr: false }
);

interface DownloadPdfButtonProps {
  lead: Lead;
  className?: string;
  variant?: "primary" | "secondary";
  label?: string;
}

export function DownloadPdfButton({
  lead,
  className,
  variant = "secondary",
  label = "Download your profile PDF",
}: DownloadPdfButtonProps) {
  const filename = `convergeo-${(lead.trading_name || lead.company_name || "profile")
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}.pdf`;

  return (
    <PDFDownloadLink
      document={<LeadProfilePdf lead={lead} />}
      fileName={filename}
      className="inline-block"
      style={{ textDecoration: "none" }}
    >
      {({ loading, error }) => (
        <Button
          variant={variant}
          size="md"
          loading={loading}
          aria-label={label}
          className={className}
          disabled={!!error}
        >
          <Download className="h-4 w-4" />
          {error ? "PDF unavailable" : loading ? "Preparing PDF…" : label}
        </Button>
      )}
    </PDFDownloadLink>
  );
}

"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Lead } from "@/lib/supabase";

interface DownloadPdfButtonProps {
  lead: Lead;
  className?: string;
  variant?: "primary" | "secondary" | "ghost";
  label?: string;
}

/**
 * Lead-page PDF download.
 *
 * Important: we DO NOT mount `<PDFDownloadLink>` on initial render. That
 * component spins up `@react-pdf/renderer`'s internal `react-reconciler` and
 * — on React 19 + Next 15 — that reconciler throws `TypeError: re is not a
 * function` during the page's first render, taking down the whole route.
 *
 * Instead we lazy-import `@react-pdf/renderer` only when the user clicks,
 * generate a blob with `pdf().toBlob()`, and trigger a regular browser
 * download. This keeps the page render path React-19-clean and gives users
 * the same one-click PDF experience.
 */
export function DownloadPdfButton({
  lead,
  className,
  variant = "secondary",
  label = "Download your profile PDF",
}: DownloadPdfButtonProps) {
  const [loading, setLoading] = useState(false);
  const [errored, setErrored] = useState(false);

  async function handleDownload() {
    if (loading) return;
    setLoading(true);
    setErrored(false);
    try {
      const [{ pdf }, { LeadProfilePdf }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/pdf/LeadProfilePdf"),
      ]);

      const blob = await pdf(<LeadProfilePdf lead={lead} />).toBlob();

      const filename = `convergeo-${(lead.trading_name || lead.company_name || "profile")
        .toString()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")}.pdf`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF generation failed", err);
      setErrored(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size="md"
      onClick={handleDownload}
      loading={loading}
      aria-label={label}
      className={className}
      disabled={errored}
    >
      <Download className="h-4 w-4" />
      {errored ? "PDF unavailable" : loading ? "Preparing PDF…" : label}
    </Button>
  );
}

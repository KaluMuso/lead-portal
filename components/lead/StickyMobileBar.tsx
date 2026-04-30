"use client";

import { Calendar } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { DownloadPdfButton } from "./DownloadPdfButton";
import type { Lead } from "@/lib/supabase";

export function StickyMobileBar({ lead }: { lead: Lead }) {
  const calendlyHref =
    process.env.NEXT_PUBLIC_CALENDLY_URL ||
    `mailto:convergeozambia@gmail.com?subject=${encodeURIComponent(
      `Schedule a call · ${lead.trading_name || lead.company_name || ""}`
    )}`;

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
        <DownloadPdfButton lead={lead} className="flex-1" label="PDF" variant="secondary" />
      </div>
    </div>
  );
}

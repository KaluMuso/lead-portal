"use client";

import { m } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, Calendar } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { humanize } from "@/lib/utils";
import { DownloadPdfButton } from "./DownloadPdfButton";
import type { Lead } from "@/lib/supabase";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LeadHero({ lead }: { lead: Lead }) {
  const name = lead.trading_name || lead.company_name || "Your business";
  const subline = [humanize(lead.sector || ""), lead.primary_city].filter(Boolean).join(" · ");

  const calendlyHref =
    process.env.NEXT_PUBLIC_CALENDLY_URL ||
    `mailto:convergeozambia@gmail.com?subject=${encodeURIComponent(`Schedule a call · ${name}`)}&body=${encodeURIComponent(
      "Hi Convergeo,\n\nI'd like to schedule a call to talk through what you'd build for us.\n\n— "
    )}`;

  const updatedDate = lead.last_enriched_at || lead.created_at;
  const freshness =
    updatedDate &&
    formatDistanceToNow(new Date(updatedDate), { addSuffix: true }).replace(/^about\s+/i, "");

  return (
    <section
      className="relative overflow-hidden bg-hero-light dark:bg-hero-dark border-b border-line"
      aria-labelledby="lead-hero-title"
    >
      <div className="max-w-3xl mx-auto px-5 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-14 relative">
        <div className="absolute right-5 top-12 sm:right-8 sm:top-16 z-[1] hidden sm:flex">
          <DownloadPdfButton lead={lead} variant="ghost" label="PDF report" className="h-10" />
        </div>

        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <div className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-convergeo-orange font-semibold pr-36 sm:pr-48">
            Convergeo · Lead Intelligence Engine
          </div>
        </m.div>

        <m.h1
          id="lead-hero-title"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05, ease }}
          className="font-display tracking-tight text-3xl sm:text-5xl font-semibold leading-[1.05] mt-2 text-ink pr-2"
        >
          {name}
        </m.h1>

        {freshness ? (
          <m.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.1, ease }}
            className="mt-2 text-subtle text-xs"
          >
            Profile updated {freshness}
          </m.p>
        ) : null}

        {subline && (
          <m.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease }}
            className="mt-3 text-muted text-base sm:text-lg"
          >
            {subline}
          </m.p>
        )}

        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease }}
          className="mt-7 flex flex-wrap gap-3"
        >
          <ButtonLink href={calendlyHref} size="md" variant="primary">
            <Calendar className="h-4 w-4" />
            Schedule a call
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <div className="sm:hidden flex-1 min-w-[140px]">
            <DownloadPdfButton lead={lead} variant="secondary" label="Download PDF" />
          </div>
        </m.div>
      </div>
      {/* Intersection sentinel for sticky CTA bar */}
      <div
        id="lead-hero-sentinel"
        className="pointer-events-none h-px w-full opacity-0"
        aria-hidden
      />
    </section>
  );
}

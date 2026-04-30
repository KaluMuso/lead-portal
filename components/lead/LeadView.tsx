"use client";

import { m } from "framer-motion";
import { Nav } from "@/components/ui/Nav";
import { LeadHero } from "./LeadHero";
import { SummaryCard } from "./SummaryCard";
import { ContactCard } from "./ContactCard";
import { DigitalReadinessCard } from "./DigitalReadinessCard";
import { GapCard } from "./GapCard";
import { OfferCard } from "./OfferCard";
import { LeadFooter } from "./LeadFooter";
import { StickyMobileBar } from "./StickyMobileBar";
import { staggerContainer } from "@/lib/motion";
import { useMounted } from "@/lib/use-mounted";
import type { Lead } from "@/lib/supabase";

export function LeadView({
  lead,
  websiteAbsoluteUrl,
}: {
  lead: Lead;
  /** Server-resolved https URL so anchors are never treated as relative to /lead/[token]. */
  websiteAbsoluteUrl: string | null;
}) {
  // Drive the page-level entrance animation off a mount flag rather than
  // `whileInView`. With `whileInView` + `viewport.once`, framer-motion runs an
  // intersection check the moment the element mounts; for a card that is
  // already in the viewport on first paint, that can flip the visible state in
  // the same tick as hydration and produce subtle SSR/CSR DOM divergence
  // (React error #418 in production). A mount gate guarantees server HTML and
  // first client paint are byte-identical, then animates after hydration.
  const mounted = useMounted();

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
      <Nav />

      <LeadHero lead={lead} />

      <main className="flex-1">
        <m.div
          variants={staggerContainer}
          initial="hidden"
          animate={mounted ? "visible" : "hidden"}
          className="max-w-3xl mx-auto px-5 sm:px-6 py-10 sm:py-14 space-y-5"
        >
          <SummaryCard lead={lead} />

          {/*
            max-w-3xl (~768px) + md:2-col squeezed each card to ~350px while `sm:` layout
            still followed the viewport — crushing the readiness breakdown. Full-width stack
            gives the score grid room to breathe.
          */}
          <div className="grid grid-cols-1 gap-5">
            <ContactCard lead={lead} websiteAbsoluteUrl={websiteAbsoluteUrl} />
            <DigitalReadinessCard lead={lead} />
          </div>

          <GapCard lead={lead} />
          <OfferCard />

          <LeadFooter lastEnrichedAt={lead.last_enriched_at} />
        </m.div>
      </main>

      <StickyMobileBar lead={lead} />
    </div>
  );
}

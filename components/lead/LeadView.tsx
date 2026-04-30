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
import type { Lead } from "@/lib/supabase";

export function LeadView({ lead }: { lead: Lead }) {
  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
      <Nav />

      <LeadHero lead={lead} />

      <main className="flex-1">
        <m.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          className="max-w-3xl mx-auto px-5 sm:px-6 py-10 sm:py-14 space-y-5"
        >
          <SummaryCard lead={lead} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <ContactCard lead={lead} />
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

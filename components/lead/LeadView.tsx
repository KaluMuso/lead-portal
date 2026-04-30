"use client";

import { m } from "framer-motion";
import { Nav } from "@/components/ui/Nav";
import { LeadHero } from "./LeadHero";
import { TrustStrip } from "./TrustStrip";
import { SummaryCard } from "./SummaryCard";
import { QuickWins } from "./QuickWins";
import { ContactCard } from "./ContactCard";
import { DigitalReadinessCard } from "./DigitalReadinessCard";
import { GapCard } from "./GapCard";
import { CaseStudyCard } from "./CaseStudyCard";
import { OfferCard } from "./OfferCard";
import { LeadFooter } from "./LeadFooter";
import { StickyCTABar } from "./StickyCTABar";
import { staggerContainer } from "@/lib/motion";
import { useMounted } from "@/lib/use-mounted";
import type { ResolvedCaseStudy } from "@/lib/case-studies";
import type { SectorBenchmarkPresentation } from "@/lib/sector-benchmark";
import type { Lead } from "@/lib/supabase";

export function LeadView({
  lead,
  sectorBenchmark,
  replyMailHref,
  caseStudy,
}: {
  lead: Lead;
  sectorBenchmark: SectorBenchmarkPresentation | null;
  replyMailHref: string | null;
  caseStudy: ResolvedCaseStudy;
}) {
  const mounted = useMounted();

  return (
    <div className="min-h-screen flex flex-col pb-[calc(9rem+env(safe-area-inset-bottom))] sm:pb-[calc(10.5rem+env(safe-area-inset-bottom))]">
      <Nav />

      <LeadHero lead={lead} />
      <TrustStrip />

      <main className="flex-1">
        <m.div
          variants={staggerContainer}
          initial="hidden"
          animate={mounted ? "visible" : "hidden"}
          className="max-w-3xl mx-auto px-5 sm:px-6 py-10 sm:py-14 space-y-5"
        >
          <SummaryCard lead={lead} />

          <div className="grid grid-cols-1 gap-5">
            <DigitalReadinessCard lead={lead} sectorBenchmark={sectorBenchmark} />
            <QuickWins scoringBreakdown={lead.scoring_breakdown} />
            <ContactCard lead={lead} />
          </div>

          <GapCard lead={lead} />

          <CaseStudyCard study={caseStudy} />

          <OfferCard />

          <LeadFooter lastEnrichedAt={lead.last_enriched_at} />
        </m.div>
      </main>

      <StickyCTABar lead={lead} replyMailHref={replyMailHref} />
    </div>
  );
}

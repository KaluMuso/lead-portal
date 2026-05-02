"use client";

import { m } from "framer-motion";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { staggerItem } from "@/lib/motion";
import type { SectorBenchmarkPresentation } from "@/lib/sector-benchmark";
import type { Lead } from "@/lib/supabase";
import { DigitalReadinessBreakdown } from "./DigitalReadinessBreakdown";

export function DigitalReadinessCard({
  lead,
  sectorBenchmark,
}: {
  lead: Lead;
  sectorBenchmark: SectorBenchmarkPresentation | null;
}) {
  return (
    <m.section variants={staggerItem}>
      <Card padding="lg">
        <CardEyebrow>Digital readiness</CardEyebrow>
        <DigitalReadinessBreakdown lead={lead} sectorBenchmark={sectorBenchmark} />
      </Card>
    </m.section>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getServiceClient } from "@/lib/supabase";
import { fetchLeadByAccessToken } from "@/lib/fetch-public-lead";
import { resolvedCaseStudy } from "@/lib/case-studies";
import { buildSectorBenchmarkCopy } from "@/lib/sector-benchmark";
import { buildProsperReplyMailto } from "@/lib/lead-public-links";
import { getPublicSiteOrigin } from "@/lib/site-origin";
import { LeadView } from "@/components/lead/LeadView";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const lead = await fetchLeadByAccessToken(token);
  if (!lead) return { title: "Lead not found" };
  const name = lead.trading_name || lead.company_name || "Your business";
  const origin = getPublicSiteOrigin();
  const ogPath = `/api/og?token=${encodeURIComponent(token)}`;

  return {
    metadataBase: new URL(origin),
    title: `${name} · Lead profile`,
    description:
      lead.summary || `Convergeo Lead Intelligence profile for ${name} — digital readiness, contact details, and tailored next steps.`,
    robots: { index: false, follow: false, nocache: true },
    // Keep the secret token out of Referer headers sent to Calendly, WhatsApp, etc.
    referrer: "no-referrer",
    openGraph: {
      title: `${name} · Convergeo`,
      description: lead.summary ?? `Digital readiness snapshot for ${name}.`,
      images: [
        {
          url: ogPath,
          width: 1200,
          height: 630,
          alt: `${name} readiness preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} · Convergeo`,
      description: lead.summary ?? `Digital readiness snapshot for ${name}.`,
      images: [ogPath],
    },
  };
}

export default async function LeadPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const lead = await fetchLeadByAccessToken(token);
  if (!lead) notFound();

  const companyDisplay = lead.trading_name || lead.company_name || "Your business";

  let sectorBenchmark = null;
  if (lead.sector && typeof lead.digital_score === "number") {
    const sb = getServiceClient();
    const { data: peerStats, error } = await sb
      .from("company_cold_leads")
      .select("digital_score")
      .eq("sector", lead.sector)
      .neq("id", lead.id)
      .limit(1000);

    if (!error && peerStats?.length) {
      const peerScores = peerStats
        .map((p) => p.digital_score)
        .filter((s): s is number => typeof s === "number");

      if (peerScores.length >= 3) {
        sectorBenchmark = buildSectorBenchmarkCopy(lead.sector, lead.digital_score, peerScores);
      }
    }
  }

  const caseStudy = resolvedCaseStudy(lead.sector);
  const replyMailHref = lead.contact_email
    ? buildProsperReplyMailto(companyDisplay)
    : null;

  return (
    <LeadView
      lead={lead}
      sectorBenchmark={sectorBenchmark}
      replyMailHref={replyMailHref}
      caseStudy={caseStudy}
    />
  );
}

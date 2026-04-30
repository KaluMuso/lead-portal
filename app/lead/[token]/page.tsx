import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getServiceClient, type Lead } from "@/lib/supabase";
import { normalizeExternalUrl } from "@/lib/url";
import { LeadView } from "@/components/lead/LeadView";

export const revalidate = 60;

async function fetchLead(token: string): Promise<Lead | null> {
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, access_token, company_name, trading_name, summary, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, pipeline_status, email_verification_status, last_enriched_at, created_at"
    )
    .eq("access_token", token)
    .maybeSingle();

  if (error || !data) return null;
  return data as Lead;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const lead = await fetchLead(token);
  if (!lead) return { title: "Lead not found" };
  const name = lead.trading_name || lead.company_name || "Your business";
  return {
    title: `${name} · Lead profile`,
    description: lead.summary || `Convergeo Lead Intelligence profile for ${name}.`,
    robots: { index: false, follow: false },
  };
}

export default async function LeadPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const lead = await fetchLead(token);
  if (!lead) notFound();
  const websiteAbsoluteUrl = normalizeExternalUrl(lead.website);
  return <LeadView lead={lead} websiteAbsoluteUrl={websiteAbsoluteUrl} />;
}

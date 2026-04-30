import { getServiceClient, type Lead } from "@/lib/supabase";

const PUBLIC_LEAD_SELECT =
  "id, access_token, company_name, trading_name, summary, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, pipeline_status, email_verification_status, last_enriched_at, created_at";

export async function fetchLeadByAccessToken(token: string): Promise<Lead | null> {
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(PUBLIC_LEAD_SELECT)
    .eq("access_token", token)
    .maybeSingle();

  if (error || !data) return null;
  return data as Lead;
}

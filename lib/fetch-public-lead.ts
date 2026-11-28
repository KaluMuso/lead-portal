import { getServiceClient, type Lead } from "@/lib/supabase";

const PUBLIC_LEAD_SELECT =
  "id, access_token, company_name, trading_name, summary, what_they_do, digital_presence, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, last_enriched_at, created_at";
// NOTE: internal pipeline fields (pipeline_status, email_verification_status),
// notes, costs and outreach drafts are deliberately NOT selected: this object is
// serialised into the public page's client payload.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidAccessToken(token: unknown): token is string {
  return typeof token === "string" && UUID_RE.test(token);
}

function withInternalDefaults(row: Record<string, unknown>): Lead {
  return { ...row, pipeline_status: null, email_verification_status: null } as unknown as Lead;
}

export async function fetchLeadByAccessToken(token: string): Promise<Lead | null> {
  // Reject anything that is not a UUID before touching the database.
  if (!isValidAccessToken(token)) return null;
  token = token.toLowerCase();
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(PUBLIC_LEAD_SELECT)
    .eq("access_token", token)
    .maybeSingle();

  // If `what_they_do` / `digital_presence` columns don't exist yet on the live DB,
  // fall back to the legacy column set so the page still renders.
  if (error) {
    const msg = error.message?.toLowerCase() || "";
    const missingCol =
      msg.includes("does not exist") ||
      msg.includes("could not find") ||
      msg.includes("column");
    if (!missingCol) return null;
    const fallbackSelect = PUBLIC_LEAD_SELECT.replace(
      ", what_they_do, digital_presence",
      ""
    );
    const { data: fallback, error: fbErr } = await sb
      .from("company_cold_leads")
      .select(fallbackSelect)
      .eq("access_token", token)
      .maybeSingle();
    if (fbErr || !fallback) return null;
    const base = fallback as unknown as Record<string, unknown>;
    return withInternalDefaults({ ...base, what_they_do: null, digital_presence: null });
  }

  if (!data) return null;
  return withInternalDefaults(data as unknown as Record<string, unknown>);
}

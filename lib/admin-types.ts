export type AdminLead = {
  id: number;
  access_token: string;
  lead_source?: LeadSource | null;
  lead_key?: string | null;
  company_name: string | null;
  trading_name?: string | null;
  summary?: string | null;
  sector: string | null;
  primary_city: string | null;
  primary_province?: string | null;
  contact_email: string | null;
  digital_score: number | null;
  pipeline_status: string | null;
  email_verification_status: string | null;
  priority?: string | null;
  last_enriched_at: string | null;
};

export type LeadSource = "manual" | "yellow_pages" | "smartsaver";

export function detectLeadSource(
  lead_source: string | null | undefined,
  lead_key: string | null | undefined
): LeadSource {
  if (lead_source === "manual" || lead_source === "yellow_pages" || lead_source === "smartsaver") {
    return lead_source;
  }
  if (lead_key?.startsWith("smartsaver_")) return "smartsaver";
  if (lead_key && lead_key.includes("_manual_")) return "manual";
  return "yellow_pages";
}

export type AnalyticsKpis = {
  total: number;
  awaiting: number;
  /** Alias for awaiting — overview KPI copy */
  awaitingApproval?: number;
  sent7d: number;
  sentDelta: number | null;
  replyRate: number;
  enrichedSpark: number[];
  sentSpark: number[];
  createdSpark: number[];
  /** Strict `pipeline_status = sent` */
  sent?: number;
  sentStrict?: number;
  replied?: number;
  meetingsBooked?: number;
  totalLeads?: number;
  /** Sent / replied / meeting — outreach denominator helper */
  outreachSent?: number;
};

export type AnalyticsResponse = {
  kpis: AnalyticsKpis;
  funnel: Array<{ status: string; count: number }>;
  verification: Array<{ status: string; count: number }>;
  daily: Array<{ date: string; count: number }>;
  sendVelocity?: Array<{ date: string; email: number; whatsapp: number }>;
  sectors: Array<{ sector: string; count: number }>;
  cities: Array<{ city: string; count: number }>;
  scoreDistribution: Array<{ bucket: string; count: number }>;
  scoreHistogramDetailed?: Array<{ bucket: string; count: number }>;
  topSectorsByAvgScore?: Array<{ sector: string; avgScore: number; count: number }>;
  pipelineDonut?: Array<{ status: string; count: number }>;
  recentActivity?: Array<{
    id: number;
    label: string;
    pipeline_status: string;
    at: string;
  }>;
  generatedAt: string;
};

export type CostsResponse = {
  daily: Array<{
    date: string;
    claude: number;
    perplexity: number;
    total: number;
    leads: number;
  }>;
  totals: {
    last7d: number;
    last30d: number;
    lifetime: number;
    qevCreditsRemaining: number;
    qevCreditsTotal: number;
    sonarToday: number;
  };
  rates: { claudePerLead: number; perplexityPerLead: number };
  backlog: {
    remaining: number;
    perDay: number;
    projectedDays: number;
    projectedCostUsd: number;
  };
  generatedAt: string;
};

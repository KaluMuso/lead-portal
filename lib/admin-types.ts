export type AdminLead = {
  id: number;
  access_token: string;
  company_name: string | null;
  sector: string | null;
  primary_city: string | null;
  contact_email: string | null;
  digital_score: number | null;
  pipeline_status: string | null;
  email_verification_status: string | null;
  last_enriched_at: string | null;
};

export type AnalyticsKpis = {
  total: number;
  awaiting: number;
  sent7d: number;
  sentDelta: number | null;
  replyRate: number;
  enrichedSpark: number[];
  sentSpark: number[];
  createdSpark: number[];
};

export type AnalyticsResponse = {
  kpis: AnalyticsKpis;
  funnel: Array<{ status: string; count: number }>;
  verification: Array<{ status: string; count: number }>;
  daily: Array<{ date: string; count: number }>;
  sectors: Array<{ sector: string; count: number }>;
  cities: Array<{ city: string; count: number }>;
  scoreDistribution: Array<{ bucket: string; count: number }>;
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

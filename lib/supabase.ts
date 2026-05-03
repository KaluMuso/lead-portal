import { createClient } from "@supabase/supabase-js";

// Browser-safe client with anon key. Reads are governed by RLS policies (we add a
// permissive policy for the lead-portal use case below) — the anon key alone cannot
// read leads without knowing an access_token.
export function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return createClient(url, anonKey);
}

// Server-only client with service_role key. Bypasses RLS — use ONLY in server-side
// route handlers (e.g., admin API routes), never in browser/client components.
export function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_KEY");
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export type Lead = {
  id: number;
  access_token: string;
  company_name: string | null;
  trading_name: string | null;
  summary: string | null;
  what_they_do: string | null;
  digital_presence: string | null;
  sector: string | null;
  primary_city: string | null;
  primary_province: string | null;
  contact_email: string | null;
  phone: string | null;
  website: string | null;
  whatsapp: string | null;
  facebook: string | null;
  digital_score: number | null;
  digital_maturity: string | null;
  scoring_breakdown: Record<string, number> | string | null;
  conversion_trigger: string | null;
  personalized_hook: string | null;
  pipeline_status: string | null;
  email_verification_status: string | null;
  last_enriched_at: string | null;
  created_at: string | null;
};

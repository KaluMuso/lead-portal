-- SECURITY FIX (found by RLS audit, 2026-07-02) — NOT YET APPLIED TO PROD.
--
-- Postgres views default to SECURITY DEFINER semantics (they run with the view
-- owner's privileges), which lets the PUBLIC anon key read lead PII through
-- these views even though the base tables are protected by default-deny RLS:
--   - v_leads_awaiting_approval  (company names, emails, hooks)
--   - v_leads_followup_due       (same)
--   - v_ab_test_reply_rates      (aggregates)
--
-- security_invoker makes each view respect the QUERYING role's RLS.
-- service_role / postgres (n8n workflows, admin API routes) bypass RLS, so
-- they are unaffected. The lead-portal never uses the anon client
-- (getPublicClient has no call sites), so nothing breaks.
ALTER VIEW public.v_leads_awaiting_approval SET (security_invoker = true);
ALTER VIEW public.v_ab_test_reply_rates SET (security_invoker = true);
ALTER VIEW public.v_leads_followup_due SET (security_invoker = true);

-- Defense in depth: revoke the default grants from the public-facing roles.
REVOKE ALL ON public.v_leads_awaiting_approval FROM anon, authenticated;
REVOKE ALL ON public.v_ab_test_reply_rates FROM anon, authenticated;
REVOKE ALL ON public.v_leads_followup_due FROM anon, authenticated;

-- Supabase advisor WARN: pin search_path on trigger functions.
ALTER FUNCTION public.set_ccl_updated_at() SET search_path = pg_catalog, public;
ALTER FUNCTION public.set_prompts_updated_at() SET search_path = pg_catalog, public;

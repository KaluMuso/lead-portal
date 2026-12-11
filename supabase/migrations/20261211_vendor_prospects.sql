-- Vendor-prospect pipeline (spec: docs/specs/vendor-prospect-pipeline.md)
-- NOT APPLIED. Do not run against the Vergency database without King's go.
-- Additive only. Rollback at the bottom.

CREATE TABLE IF NOT EXISTS public.prospect_campaigns (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vendor_prospects (
  id BIGSERIAL PRIMARY KEY,
  campaign_id BIGINT NOT NULL REFERENCES public.prospect_campaigns(id) ON DELETE RESTRICT,
  dedupe_key TEXT NOT NULL,
  company_name TEXT NOT NULL,
  trading_name TEXT,
  sector TEXT,
  area TEXT,
  landmark TEXT,
  city TEXT,
  business_phone TEXT,
  whatsapp TEXT,
  business_email TEXT,
  email_source_url TEXT,            -- non-null only when the email is published; gates email sending
  facebook_url TEXT,
  instagram_url TEXT,
  website TEXT,
  google_maps_url TEXT,
  sells_online_now TEXT,
  approx_followers TEXT,
  source_url TEXT,
  date_checked DATE,
  confidence TEXT CHECK (confidence IN ('high','medium','low')),
  review_flags TEXT[] NOT NULL DEFAULT '{}',
  notes TEXT,
  shortlist_rank INT,
  hold_note TEXT,                   -- e.g. "King decides"; blocks WhatsApp/email until cleared
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN (
    'new','visit_booked','send_info','call_back','no_answer','wrong_number',
    'not_now','do_not_contact','onboarding'
  )),
  next_step_at DATE,
  next_step_note TEXT,
  last_contacted_at TIMESTAMPTZ,
  owner TEXT,
  import_batch_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, dedupe_key)
);
CREATE INDEX IF NOT EXISTS idx_vendor_prospects_due ON public.vendor_prospects (next_step_at) WHERE status NOT IN ('wrong_number','do_not_contact','onboarding');
CREATE INDEX IF NOT EXISTS idx_vendor_prospects_status ON public.vendor_prospects (campaign_id, status);

CREATE TABLE IF NOT EXISTS public.prospect_events (
  id BIGSERIAL PRIMARY KEY,
  prospect_id BIGINT NOT NULL REFERENCES public.vendor_prospects(id) ON DELETE CASCADE,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  kind TEXT NOT NULL CHECK (kind IN ('import','status_change','note','draft_approved','whatsapp_opened','email_sent','unsubscribed','hold_cleared','reinstated')),
  from_status TEXT,
  to_status TEXT,
  detail TEXT
);
CREATE INDEX IF NOT EXISTS idx_prospect_events_prospect ON public.prospect_events (prospect_id, at DESC);

CREATE TABLE IF NOT EXISTS public.prospect_drafts (
  id BIGSERIAL PRIMARY KEY,
  prospect_id BIGINT NOT NULL REFERENCES public.vendor_prospects(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp','email')),
  template_key TEXT,
  subject TEXT,
  body TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','approved','used','rejected')),
  approved_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prospect_optouts (
  id BIGSERIAL PRIMARY KEY,
  email TEXT,
  phone TEXT,
  reason TEXT,
  source TEXT NOT NULL CHECK (source IN ('unsubscribe_link','reply','manual','import')),
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_prospect_optouts_email ON public.prospect_optouts (lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_prospect_optouts_phone ON public.prospect_optouts (phone) WHERE phone IS NOT NULL;

-- RLS on, no policies: only the service-role admin API routes can touch these.
ALTER TABLE public.prospect_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_optouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.prospect_campaigns, public.vendor_prospects, public.prospect_events,
  public.prospect_drafts, public.prospect_optouts FROM anon, authenticated;

-- ROLLBACK (manual):
--   DROP TABLE public.prospect_optouts, public.prospect_drafts, public.prospect_events,
--     public.vendor_prospects, public.prospect_campaigns;

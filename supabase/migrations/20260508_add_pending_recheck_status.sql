-- Allow new pipeline_status value
ALTER TABLE company_cold_leads DROP CONSTRAINT IF EXISTS company_cold_leads_pipeline_status_check;
ALTER TABLE company_cold_leads ADD CONSTRAINT company_cold_leads_pipeline_status_check
  CHECK (pipeline_status IN (
    'awaiting_approval','approved','sent','replied','bounced','unsubscribed',
    'meeting_booked','skipped','manual_pending','new','pending_recheck'
  ));

-- Track recheck attempts so we can stop infinite loops
ALTER TABLE company_cold_leads ADD COLUMN IF NOT EXISTS recheck_count INT DEFAULT 0;
ALTER TABLE company_cold_leads ADD COLUMN IF NOT EXISTS last_recheck_at TIMESTAMPTZ;

-- Surfaced on the Non-Replies page; ensure the column exists even on older DBs
ALTER TABLE company_cold_leads ADD COLUMN IF NOT EXISTS bounce_reason TEXT;

-- Helpful index for the non-replies query
CREATE INDEX IF NOT EXISTS idx_leads_non_replies ON company_cold_leads (pipeline_status, replied_at, sent_at);

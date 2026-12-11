# Runbook: apply prospect tables + security_invoker fix to the Vergency database

Status: REHEARSED on a local Postgres 16 stand-in; NOT applied to Vergency. Needs King's explicit go.
Project ref in `.env.example`: `zjnraczsupmtfrcfkrrx` (confirm this is the live Vergency project before step 2).

## Rehearsal result (local stand-in, 11 Dec)
The stand-in had the same view/function names as the real schema, roles anon/authenticated/service_role, and RLS on `company_cold_leads`. It is a stand-in, not a dump of the live schema (no prod credentials were used).
- Before: `anon` could read `v_leads_awaiting_approval` (the leak). After `20260702_lock_down_views_rls_bypass.sql`: `anon` gets "permission denied".
- `20261211_vendor_prospects.sql`: 5 tables with RLS on; `anon` denied; re-running it is a no-op (idempotent).
- Constraints checked: duplicate `(campaign_id, dedupe_key)` rejected, invalid status rejected, opt-out row with neither email nor phone rejected, default status is `new`.
- Rollback checked: dropping the 5 tables and `RESET (security_invoker)` on the 3 views both succeed.
- Not proven by the stand-in: that live `service_role` can still read the 3 views (Supabase grants it by default) — step 3 checks it on the real DB.

## Steps (King runs these himself, in the Supabase SQL editor of the LIVE Vergency project)

**0. Confirm the project.** Dashboard → Project Settings → General: the Reference ID must be the live Vergency project (`.env.example` shows `zjnraczsupmtfrcfkrrx`, which may be a placeholder). Send Claude the ref; stop if it does not match what Vercel's `NEXT_PUBLIC_SUPABASE_URL` points to.

**1. Backup.** Dashboard → Database → Backups: note the latest backup time (or run a manual backup if on a plan that has it). Nothing below deletes data.

**2. Pre-checks (read-only).** Paste and run. Expected results in the comments.
```sql
-- expect 3 rows (the views)
select relname from pg_class where relkind='v' and relname in ('v_leads_awaiting_approval','v_leads_followup_due','v_ab_test_reply_rates');
-- expect 2 rows
select proname from pg_proc where proname in ('set_ccl_updated_at','set_prompts_updated_at');
-- expect 0 rows (new tables must not exist yet)
select table_name from information_schema.tables where table_schema='public' and table_name in ('prospect_campaigns','vendor_prospects','prospect_events','prospect_drafts','prospect_optouts');
-- current view options (security_invoker should be absent/false)
select relname, reloptions from pg_class where relname in ('v_leads_awaiting_approval','v_leads_followup_due','v_ab_test_reply_rates');
```
If any expectation fails, stop and send Claude the output.

**3. Security fix (3 views).** Paste the whole file `supabase/migrations/20260702_lock_down_views_rls_bypass.sql` and run. Then check:
```sql
set role service_role; select count(*) from v_leads_awaiting_approval; reset role;  -- must succeed
set role anon;         select count(*) from v_leads_awaiting_approval; reset role;  -- must say permission denied
select relname, reloptions from pg_class where relname in ('v_leads_awaiting_approval','v_leads_followup_due','v_ab_test_reply_rates'); -- security_invoker=true
```
Then open the portal `/admin` Leads page and the n8n workflows that read these views (they use service_role): both must still load. If the service_role check fails or admin breaks, run the rollback below and tell Claude.

**4. Prospect tables.** Paste the whole file `supabase/migrations/20261211_vendor_prospects.sql` and run. Check:
```sql
-- expect 5 rows, all relrowsecurity = true
select relname, relrowsecurity from pg_class where relname in ('prospect_campaigns','vendor_prospects','prospect_events','prospect_drafts','prospect_optouts') order by 1;
```
Dashboard → Advisors → Security: no new warnings for these tables.

**5. Tell Claude "applied".** Claude then tests import/list against the real tables (preview only, no contact).

## Rollback
```sql
-- step 3 (views)
alter view public.v_leads_awaiting_approval reset (security_invoker);
alter view public.v_leads_followup_due reset (security_invoker);
alter view public.v_ab_test_reply_rates reset (security_invoker);
grant select on public.v_leads_awaiting_approval, public.v_leads_followup_due, public.v_ab_test_reply_rates to service_role;
-- step 4 (tables are empty until the first import, so nothing is lost)
drop table public.prospect_optouts, public.prospect_drafts, public.prospect_events, public.vendor_prospects, public.prospect_campaigns;
```

Nothing here sends a message or contacts a lead.

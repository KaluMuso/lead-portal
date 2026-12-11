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

## Steps (King runs or approves each)
1. **Backup**: Supabase dashboard → Database → Backups (or `pg_dump` of `company_cold_leads` and the 3 views' definitions). Note the time.
2. **Read-only pre-checks** (SQL editor):
   - `select relname, relkind from pg_class where relname in ('v_leads_awaiting_approval','v_leads_followup_due','v_ab_test_reply_rates');` → 3 views exist.
   - `select proname from pg_proc where proname in ('set_ccl_updated_at','set_prompts_updated_at');` → both exist (the migration alters them).
   - `select table_name from information_schema.tables where table_name in ('prospect_campaigns','vendor_prospects','prospect_events','prospect_drafts','prospect_optouts');` → expect 0 rows.
   - List the n8n workflows that read the 3 views and confirm they use the service_role credential.
3. **Apply** `supabase/migrations/20260702_lock_down_views_rls_bypass.sql`, then immediately: `set role service_role; select count(*) from v_leads_awaiting_approval;` (must work) and, as anon (use the anon key against `/rest/v1/v_leads_awaiting_approval`), expect 401/permission denied. Open `/admin` Leads tab to confirm it still loads.
4. **Apply** `supabase/migrations/20261211_vendor_prospects.sql`. Verify 5 tables, `relrowsecurity = true` on each, and `get_advisors` shows no new RLS warnings.
5. **If step 3 breaks anything**: `ALTER VIEW public.<view> RESET (security_invoker);` for each view, and re-grant what the n8n/admin role needs. **If step 4 is wrong**: `DROP TABLE public.prospect_optouts, public.prospect_drafts, public.prospect_events, public.vendor_prospects, public.prospect_campaigns;` (empty at this point, so nothing is lost).
6. Tell Claude "applied"; the import/list/drafts PRs continue from there.

Nothing here sends a message or contacts a lead.

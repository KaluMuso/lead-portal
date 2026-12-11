# Vendor-prospect pipeline (Lead Portal) — spec

Status: DRAFT for King's review · 11 Dec 2026 · Owner: King (Kaluba Prosper Musonda)

## 1. Goal

Turn the researched Lusaka retail lead lists into a call-and-visit pipeline for onboarding **vendors** to Convergeo, inside the existing Lead Portal admin. It is a **manual, approve-first** tool: it helps King decide who to contact next, prepares drafts, and tracks outcomes. It never sends anything by itself.

## 2. Hard rules (non-negotiable)

1. **No automatic sending, ever.** No n8n send, no cron send, no bulk send.
2. **WhatsApp = 1:1 click-to-chat only.** The portal builds a `https://wa.me/<digits>?text=<draft>` link; King taps it, the WhatsApp app opens with the text prefilled, King presses send himself. One lead per click. No WAHA, no Cloud API from this tool.
3. **Every draft needs approval first.** A draft has `draft → approved` state; the WhatsApp button and the email send button are disabled until a human sets `approved` (and editing the text drops it back to `draft`).
4. **Email only to leads with a published email** (`email_source_url` present, i.e. the address appears on the business's own public page/listing) and not on the opt-out list. Every email carries a one-click unsubscribe link and a plain-text unsubscribe line. Email is sent one at a time by King pressing "Send" on an approved draft (provider: Resend, from the Convergeo sending domain), never in batches.
5. **Do-not-contact is absolute.** Import skips them; the status cannot be changed away from `do_not_contact` except by an explicit "reinstate" action that is logged. Opt-out list is checked at approval time and again at send time.
6. **Nothing touches the Vergency database without King's go.** This PR only adds migration *files* and code. Nothing is applied. See section 9.
7. **No leads are contacted as part of building this.**

## 3. Data model (new tables, additive only)

Existing `company_cold_leads` (Lead Intelligence Engine) is left alone. Vendor prospects are a separate set so the cold-outreach pipeline and its statuses are not disturbed.

`prospect_campaigns`: `id`, `name` (unique), `description`, `created_at`. Example: `lusaka-retail-2026-12`.

`vendor_prospects`:
- identity/contact: `id`, `campaign_id`, `company_name`, `trading_name`, `sector`, `area`, `landmark`, `city`, `business_phone`, `whatsapp`, `business_email`, `email_source_url` (null unless published), `facebook_url`, `instagram_url`, `website`, `google_maps_url`, `sells_online_now`, `approx_followers`, `source_url`, `date_checked`
- research quality: `confidence` (high/medium/low), `review_flags` (text[]), `notes`, `shortlist_rank` (nullable)
- pipeline: `status` (see 4), `next_step_at` (date), `next_step_note`, `last_contacted_at`, `owner`
- audit: `import_batch_id`, `created_at`, `updated_at`
- unique key `(campaign_id, dedupe_key)` where `dedupe_key` = normalised phone, else lower(company_name)+area; re-import updates research fields but never overwrites `status`, `next_step_*` or notes the human wrote.

`prospect_events`: append-only log (`prospect_id`, `at`, `kind` = status_change / note / draft_approved / whatsapp_opened / email_sent / unsubscribed / import, `from_status`, `to_status`, `detail`). `whatsapp_opened` is recorded when King clicks the button (we cannot know it was sent).

`prospect_drafts`: `id`, `prospect_id`, `channel` (whatsapp/email), `subject`, `body`, `state` (draft/approved/used/rejected), `approved_at`, `approved_by`, `template_key`.

`prospect_optouts`: `id`, `email` (lower), `phone` (digits), `reason`, `source` (unsubscribe_link / reply / manual), `at`. Checked by email and by phone.

RLS on all five: enabled, no policies, grants revoked from `anon`/`authenticated`. Only the service-role admin API routes read/write (same model as the rest of the portal).

## 4. Statuses

`new` (imported, nothing done; added because import needs a start state), `visit_booked`, `send_info`, `call_back`, `no_answer`, `wrong_number`, `not_now`, `do_not_contact`, `onboarding`.

Labels: Visit booked, Send info, Call back, No answer, Wrong number, Not now, Do not contact, Onboarding.

Default next-step suggestions when a status is set (editable): Call back +2 days, No answer +1 day (max 3 tries, then suggest Not now), Send info +1 day, Visit booked = the visit date, Not now +30 days, Wrong number / Do not contact / Onboarding = none. `do_not_contact` and `wrong_number` leave the due list.

## 5. CSV import

Admin → Prospects → Import. Accepts the research CSVs (`master-leads.flagged.csv`, `top-30-shortlist.csv` columns). Preview first (counts: new / updated / skipped, with reasons), then confirm.

- `campaign` is chosen or created at import time.
- Keeps `review_flags` (split on ` | `), `confidence`, `notes`, source URL, and `shortlist_rank`/`shortlist_note` when present.
- "not found" / blank cells become null. An email is stored in `business_email` but only counts as publishable if the source row marks it published; the research files do not prove that, so by default `email_source_url` stays null and **email stays disabled** until King confirms the source for that lead.
- **Skipped rows**: any row whose status/flags/notes/shortlist note says do-not-contact in the sense of *prospect asked not to be contacted*, any phone/email already on `prospect_optouts`, and rows with no phone, WhatsApp, or email at all (nothing to act on, listed in the preview).
- **Important distinction**: the top-30 file's text "DO NOT CONTACT: King decides" is a *hold*, not a prospect opt-out. Those rows import as `new` with a visible "Hold: King decides" tag and the WhatsApp/email buttons stay disabled until King clears the hold per lead. Rows explicitly marked `status=do_not_contact` (or a `do_not_contact` column = yes) are skipped.
- Flags shown as chips on the lead (LOW-CONFIDENCE, CHAIN/CORPORATE, OFF-PILOT sector, search-tool-link source). Default filter hides chain/corporate and off-pilot sectors; one toggle shows them.

## 6. Vendor-prospect view and daily due list

- List with campaign filter, status filter, sector, confidence, flags, "has email", search; sortable by next step date; shortlist rank pinned.
- Row detail drawer: contact details with tel:/WhatsApp buttons, flags, notes, event timeline, draft editor, status + next-step date picker.
- **Daily due list** (the landing view): prospects where `next_step_at <= today` and status not in (`wrong_number`, `do_not_contact`, `onboarding`), overdue first, then by shortlist rank. Dates are Africa/Lusaka (UTC+2).

## 7. Drafts, WhatsApp, email

- Templates (editable in code, English first): intro WhatsApp, "send info" follow-up, visit confirmation, call-back nudge, intro email. Merge fields: trading name, area, sector, King's name. Copy follows the existing pilot rules: brand is "Convergeo" (shop at vergeo5.com), products only for the pilot, "Mobile Money" never "MoMo", escrow wording "held by Convergeo", **no promises about commission until the founding-vendor offer is live**, no claims about WhatsApp notifications.
- Flow: "Create draft" from a template → edit → **Approve** → button enabled.
- WhatsApp button builds the `wa.me` link from the lead's WhatsApp number (digits only, E.164 without `+`); disabled if no number, if on hold, if `do_not_contact`/`wrong_number`, or draft not approved. Opening is logged as `whatsapp_opened`; King then sets the status himself.
- Email: "Send" visible only when the lead has a published email, is not opted out, and the draft is approved. Sends one message via Resend with `List-Unsubscribe` + `List-Unsubscribe-Post` headers and a footer unsubscribe link. Sending is part of a later PR and stays behind env flag `PROSPECT_EMAIL_ENABLED` (default off).
- Unsubscribe: public route `/unsubscribe/[token]` (signed, no login). Confirms, adds to `prospect_optouts`, sets the lead `do_not_contact`, logs an event. Also honours replies "stop"/"no" when King sets Do not contact manually, which adds phone/email to the opt-out list.

## 8. Monday summary

A page and a copy-as-text block (not an automatic message) for the week ending Sunday: counts by status, new this week, visits booked / done, onboarded, no-answer streaks, top overdue, opt-outs this week, and the week's due list. A cron may *prepare* it (read-only, no sending) and show it at the top of the portal on Monday 07:00 Lusaka; delivery to King by email/Slack is a separate decision.

## 9. Database safety (Vergency Supabase)

- This PR contains **only SQL files**: `supabase/migrations/20261211_vendor_prospects.sql` (new tables, RLS on, no policies) and the **existing** `20260702_lock_down_views_rls_bypass.sql` (security_invoker on `v_leads_awaiting_approval`, `v_leads_followup_due`, `v_ab_test_reply_rates`, plus search_path pins). It is already in the repo and marked "NOT YET APPLIED TO PROD".
- Neither is applied by CI or by me. Before anything touches the database: King is told via the coordinator with the exact statements, a dry-run on a Supabase branch/copy, and the n8n workflows that read those views are checked (they use service_role and are unaffected, per the file's note).
- Rollback for the new tables is `DROP TABLE` in reverse order (listed at the end of the migration). The view fix is reversed with `ALTER VIEW … RESET (security_invoker)`.

## 10. Build plan (small commits, draft PR)

1. Spec + migration files + pure libs with tests (status/next-step rules, CSV parse/map/skip logic, wa.me builder, draft templates, unsubscribe token). **This PR.**
2. Admin API routes + import UI (preview/confirm) — needs the tables, so after King's DB go.
3. Prospect list/detail + due list.
4. Drafts + WhatsApp click-to-chat.
5. Email send (flagged off) + unsubscribe page + opt-out list.
6. Monday summary.

## 11. Open questions for King

1. OK to add a `new` status in front of your eight?
2. Top-30 "DO NOT CONTACT: King decides" rows: treated as hold-until-cleared, not as opt-out. Right?
3. Which sending domain/address for prospect email (Resend), and your name/number in the footer?
4. Max "No answer" tries before suggesting Not now: 3?

# Convergeo Lead Portal

Per-lead Next.js page so prospects can see what Convergeo's Lead Intelligence Engine has scraped about them, plus an admin dashboard for Prosper.

## Routes

- `/` — minimal landing page
- `/lead/[token]` — public-with-token view of a single lead's enrichment data. Token is the `access_token` UUID from the `company_cold_leads` row. Anyone with the URL can read the page.
- `/admin` — password-gated admin dashboard listing all leads, with a search box and per-lead links to the public view

## Setup

1. **Install dependencies:**
   ```
   cd lead-portal
   npm install
   ```

2. **Create `.env.local` from `.env.example`:**
   - `NEXT_PUBLIC_SUPABASE_URL` — your project URL (already set in `.env.example`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase Project Settings → API → anon public
   - `SUPABASE_SERVICE_KEY` — Supabase Project Settings → API → service_role (server-only, never commit)
   - `ADMIN_PASSWORD` — pick any long random string

3. **Local dev:**
   ```
   npm run dev
   ```
   Open `http://localhost:3000/admin` to test the admin view, then click any lead's "view →" link to see the public page.

## Deploy to Vercel

1. Push this `lead-portal/` folder to a new GitHub repo (or import directly into Vercel).
2. Vercel → Import Project → select repo.
3. In Vercel project settings → **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_KEY`
   - `ADMIN_PASSWORD`
4. Deploy. Vercel auto-detects Next.js. You'll get a URL like `https://convergeo-lead-portal.vercel.app`.
5. (Optional) Add a custom subdomain — e.g., `leads.vergeo.company` → in Porkbun DNS, add a CNAME record pointing to Vercel's edge (Vercel UI shows the exact target).

## Sharing per-lead URLs

The `access_token` UUID is auto-generated on each `company_cold_leads` insert (we added a `DEFAULT gen_random_uuid()` in the migration). For lead id 1 with token `abc-123…`:

```
https://leads.vergeo.company/lead/abc-123-...
```

Drop this URL into the email body or WhatsApp message that LIE 6 sends. To do that, update the Convergeo enrichment prompt v8 to include a placeholder, OR add a Code node in LIE 6 that builds the URL just before Send Cold Email.

## Security notes

- The `lead/[token]` route uses the **service_role key** server-side, so RLS isn't required for the lookup. Anyone with the token URL can view the page — that's the intended threat model for a "share this with a prospect" feature.
- The `/admin` route is gated by a session cookie set after correct password match. Rotate `ADMIN_PASSWORD` to invalidate all live sessions.
- Tokens are UUIDs (~10^36 entropy), unguessable — but anyone forwarded a URL can view that lead. If you need stronger gating per lead, add an OTP step (lead enters their company name to view, etc.).
- Never expose `SUPABASE_SERVICE_KEY` to the browser — it's only used in `app/api/*` route handlers (server-side).

## Schema dependencies

This app reads:
- `public.company_cold_leads` (filtered by `access_token` for public route, full select for admin)

It does not write to the database. All writes happen via the n8n LIE workflows.

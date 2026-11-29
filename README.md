# Convergeo Lead Portal

A polished Next.js 15 app that exposes Convergeo's Lead Intelligence Engine to two audiences:

- **Prospects** — open `/lead/<uuid>` and see what Convergeo has learned about their business, with a downloadable PDF.
- **Admin (Prosper)** — `/admin` (password-gated) is a 3-tab analytics dashboard: Overview, Leads, and Cost & usage.

The portal is designed, themed, and animated end-to-end. Light + dark mode with smooth cross-fades, animated KPI tiles, scroll-triggered card reveals, and a brand-consistent PDF export. All animations respect `prefers-reduced-motion`.

## Routes

| Route                                | Audience    | Notes                                                           |
| ------------------------------------ | ----------- | --------------------------------------------------------------- |
| `/`                                  | Anyone      | Public landing — hero, value props, "what we ship".             |
| `/lead/[token]`                      | Prospect    | Hero, summary, contact list, animated digital readiness ring + bars, gap callout, offer card, PDF download. |
| `/admin`                             | Admin       | Login (password) → dashboard with tabs: Overview / Leads / Cost & usage. |
| `/api/admin/login`                   | Server      | Sets HttpOnly session cookie.                                   |
| `/api/admin/leads`                   | Server      | List of leads (light columns).                                  |
| `/api/admin/leads/[id]`              | Server      | Full lead detail for the slide-over sheet.                      |
| `/api/admin/leads/[id]/pdf`          | Server      | Server-rendered branded PDF for bulk export.                    |
| `/api/admin/analytics`               | Server      | KPIs, funnel, verification, daily volume, sectors, cities, score histogram. |
| `/api/admin/costs`                   | Server      | Per-day spend, totals, QEV credits, backlog projection.         |

## Setup

```bash
cd lead-portal
npm install
cp .env.example .env.local   # fill in Supabase + ADMIN_PASSWORD
npm run dev
```

Then open `http://localhost:3000/admin` to test the admin view, or paste a real `access_token` from `company_cold_leads` into `/lead/<token>`.

### Environment variables

See `.env.example`. The required ones are `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, and `ADMIN_PASSWORD`. Optional ones (`COST_PER_LEAD_*`, `LIE_BACKLOG_*`) drive the Cost tab projections.

`ADMIN_SESSION_SECRET` (recommended) is the HMAC key for admin session tokens. It falls back to `ADMIN_PASSWORD` if unset, but set a separate long random value in production (e.g. `openssl rand -hex 32`). Rotate it to invalidate all admin sessions.

## Approving leads

Enriched leads wait in `awaiting_approval`. In **Admin → Leads**, tick the leads (or use "Show awaiting approval only"), then:

- **Approve & send (N)** opens a confirmation dialog listing the businesses. Only after you click the confirm button are the leads set to `approved` and n8n notified. Messages are sent by your n8n outreach workflow, not by the portal.
- **Reject (N)** marks the leads `skipped`. "Reset to awaiting" undoes it.
- The same buttons, plus the drafted email/WhatsApp text, appear in a lead's detail sheet.

Only leads currently in `awaiting_approval` are changed; anything else in your selection is ignored and reported back. Set `N8N_APPROVE_WEBHOOK_URL` (and optionally `N8N_WEBHOOK_SECRET`, sent as `X-Webhook-Secret`) so the portal can POST `{event: "leads_approved", ids, approved_at}` to n8n. If the webhook is missing or fails, the approval is still saved and the portal tells you n8n wasn't notified.

## Tech stack

- **Next.js 15** (App Router, React 19, server components for data, client components for interaction)
- **Tailwind CSS** with semantic CSS-variable tokens (light/dark) + `@tailwindcss/typography`
- **Framer Motion** for micro-interactions, hero entrances, scroll-triggered reveals, animated counters
- **Recharts 3** for area / bar / pie / stacked / sparkline charts
- **Radix UI** primitives for tabs, dialog (sheet), tooltip
- **next-themes** for light/dark/system theme switching
- **lucide-react** for icons
- **@react-pdf/renderer** for client-side and server-side branded PDF
- **SWR** for analytics + leads polling on the dashboard
- **class-variance-authority + clsx + tailwind-merge** for variant-driven primitives

## Design system

The portal uses semantic Tailwind tokens defined in `app/globals.css`:

- `bg-canvas` (page background), `bg-surface` (card), `bg-elevated` (raised surface)
- `text-ink`, `text-muted`, `text-subtle`
- `border-line`, `border-strong`
- Brand `convergeo-orange` (`#cd5c34`) with full 50–900 ramp for dark/light variants

Switching themes cross-fades smoothly because every element transitions `background-color` and `color` over 300ms. The `ThemeToggle` cycles light → dark → system.

## Animation conventions

- All page enter: fade + 8px slide-up, 400ms, easeOut
- Card stagger: 50ms between siblings
- Bars and rings: 800–1200ms with easeOutCubic
- Hover micro-interactions: spring scale (1.02 / 0.97)
- Reduced motion: detected via `useReducedMotion()` and CSS `prefers-reduced-motion` — animations collapse to instant final state.

## Deploy to Vercel

1. Push this `lead-portal/` folder to GitHub (or import directly into Vercel).
2. Vercel → Import Project → select repo.
3. Add the environment variables from `.env.example` to Vercel project settings.
4. Deploy. Vercel auto-detects Next.js. You'll get a URL like `https://convergeo-lead-portal.vercel.app`.
5. (Optional) Custom domain — add `leads.vergeo.company` in Vercel → DNS via CNAME.

## Sharing per-lead URLs

Each row in `company_cold_leads` has an auto-generated `access_token` UUID. Share:

```
https://leads.vergeo.company/lead/<access_token>
```

## Security model

- `/lead/[token]` reads via the **service_role key** server-side; the URL itself is the only auth.
- `/admin` login checks the password in constant time and is rate-limited (5 failed attempts per 15 min per IP → 15 min lockout; in-memory, per instance). On success it sets an HttpOnly cookie holding an HMAC-SHA256-signed token (`v1.<issuedAt>.<signature>`) keyed by `ADMIN_SESSION_SECRET`. Every `/api/admin/*` route verifies the signature and an 8-hour expiry via `verifyAdmin()` in `lib/admin-auth.ts`. Rotate `ADMIN_SESSION_SECRET` to invalidate sessions.
- Tokens are UUIDs (~10^36 entropy), unguessable.
- Service-role key never reaches the browser — only used in `app/api/*` route handlers.

## Schema

This app reads `public.company_cold_leads`. It never writes — all writes happen via the n8n LIE workflows.

## Quality checks

```bash
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint flat config (clean)
npm run build      # Production build (clean)
```

All pass with zero warnings on every commit. CI (GitHub Actions, `.github/workflows/ci.yml`) runs typecheck → lint → build on every push to `main` and on PRs.

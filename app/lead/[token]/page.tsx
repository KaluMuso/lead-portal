import { notFound } from "next/navigation";
import { getServiceClient, type Lead } from "@/lib/supabase";

export const revalidate = 60; // cache lead pages for 1 minute

async function fetchLead(token: string): Promise<Lead | null> {
  // Use service client server-side. The token is the only authentication —
  // anyone holding the URL can view this lead's enrichment data.
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, access_token, company_name, trading_name, summary, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, pipeline_status, email_verification_status, last_enriched_at, created_at"
    )
    .eq("access_token", token)
    .maybeSingle();

  if (error || !data) return null;
  return data as Lead;
}

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="w-32 text-convergeo-muted">{label}</div>
      <div className="flex-1 h-2 bg-convergeo-line rounded">
        <div className="h-full rounded bg-convergeo-orange" style={{ width: `${pct}%` }} />
      </div>
      <div className="w-12 text-right tabular-nums">
        {value} / {max}
      </div>
    </div>
  );
}

export default async function LeadPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lead = await fetchLead(token);
  if (!lead) notFound();

  let breakdown: Record<string, number> = {};
  try {
    if (typeof lead.scoring_breakdown === "string") {
      breakdown = JSON.parse(lead.scoring_breakdown);
    } else if (lead.scoring_breakdown && typeof lead.scoring_breakdown === "object") {
      breakdown = lead.scoring_breakdown as Record<string, number>;
    }
  } catch {
    breakdown = {};
  }

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-xs uppercase tracking-wider text-convergeo-muted mb-2">
          Convergeo Lead Intelligence Engine
        </div>
        <h1 className="text-3xl font-semibold mb-1">
          {lead.trading_name || lead.company_name || "Your business"}
        </h1>
        <div className="text-convergeo-muted mb-8">
          {[lead.sector, lead.primary_city].filter(Boolean).join(" · ")}
        </div>

        {lead.summary && (
          <section className="bg-white border border-convergeo-line rounded-xl p-6 mb-6">
            <h2 className="text-xs uppercase tracking-wider text-convergeo-muted mb-3">
              What we know
            </h2>
            <p className="leading-relaxed">{lead.summary}</p>
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <section className="bg-white border border-convergeo-line rounded-xl p-6">
            <h2 className="text-xs uppercase tracking-wider text-convergeo-muted mb-3">
              Contact details on file
            </h2>
            <dl className="text-sm space-y-2">
              <div>
                <dt className="text-convergeo-muted">Email</dt>
                <dd>{lead.contact_email || "—"}</dd>
              </div>
              <div>
                <dt className="text-convergeo-muted">Phone</dt>
                <dd>{lead.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-convergeo-muted">WhatsApp</dt>
                <dd>{lead.whatsapp || "—"}</dd>
              </div>
              <div>
                <dt className="text-convergeo-muted">Website</dt>
                <dd>{lead.website ? <a className="text-convergeo-orange hover:underline" href={lead.website} target="_blank" rel="noreferrer">{lead.website}</a> : "—"}</dd>
              </div>
              <div>
                <dt className="text-convergeo-muted">Facebook</dt>
                <dd>{lead.facebook || "—"}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-white border border-convergeo-line rounded-xl p-6">
            <h2 className="text-xs uppercase tracking-wider text-convergeo-muted mb-3">
              Digital readiness
            </h2>
            <div className="text-3xl font-semibold mb-1">{lead.digital_score ?? "—"} / 100</div>
            <div className="text-sm text-convergeo-muted mb-4">{lead.digital_maturity || ""}</div>
            <div className="space-y-2">
              <ScoreBar label="Website" value={Number(breakdown.website || 0)} max={30} />
              <ScoreBar label="Social" value={Number(breakdown.social || 0)} max={20} />
              <ScoreBar label="Lead capture" value={Number(breakdown.lead_capture || 0)} max={20} />
              <ScoreBar label="Payments" value={Number(breakdown.payments || 0)} max={20} />
              <ScoreBar label="Local signal" value={Number(breakdown.local_signal || 0)} max={10} />
            </div>
          </section>
        </div>

        {lead.conversion_trigger && (
          <section className="bg-white border border-convergeo-line rounded-xl p-6 mb-6">
            <h2 className="text-xs uppercase tracking-wider text-convergeo-muted mb-3">
              The gap we spotted
            </h2>
            <p className="leading-relaxed">{lead.conversion_trigger}</p>
            {lead.personalized_hook && (
              <p className="leading-relaxed text-convergeo-muted text-sm mt-3">{lead.personalized_hook}</p>
            )}
          </section>
        )}

        <section className="bg-white border border-convergeo-line rounded-xl p-6 mb-6">
          <h2 className="text-xs uppercase tracking-wider text-convergeo-muted mb-3">
            What we&apos;d build for you
          </h2>
          <p className="leading-relaxed text-sm mb-3">
            Convergeo builds websites and apps for Zambian businesses, plus automation that
            handles the repetitive daily work — WhatsApp inquiries, order routing, reporting.
          </p>
          <p className="leading-relaxed text-sm mb-3">
            Deployment runs 3-5 days for the Vergeo Instant-Connect WhatsApp bridge. We&apos;ve helped
            30+ Zambian businesses get this kind of setup running.
          </p>
          <a
            className="inline-block mt-2 px-4 py-2 bg-convergeo-orange text-white rounded-lg text-sm hover:opacity-90"
            href="https://vergeo.company"
            target="_blank"
            rel="noreferrer"
          >
            Visit vergeo.company →
          </a>
        </section>

        <footer className="text-xs text-convergeo-muted">
          <p>
            This page is generated from publicly available information about your business. If
            anything here is inaccurate, reply to the email we sent or contact{" "}
            <a className="text-convergeo-orange hover:underline" href="mailto:convergeozambia@gmail.com">
              convergeozambia@gmail.com
            </a>{" "}
            and we&apos;ll fix it or remove your record.
          </p>
          <p className="mt-2">
            Data last refreshed:{" "}
            {lead.last_enriched_at ? new Date(lead.last_enriched_at).toLocaleDateString() : "—"}
          </p>
        </footer>
      </div>
    </main>
  );
}

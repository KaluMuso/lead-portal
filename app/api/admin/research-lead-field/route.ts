import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { sanitizeHttpUrl } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ResearchableField =
  | "contact_email"
  | "phone"
  | "whatsapp"
  | "website"
  | "facebook"
  | "linkedin"
  | "instagram";

type LeadShape = {
  id: number;
  company_name: string | null;
  trading_name: string | null;
  website: string | null;
  notes?: string | null;
};

const PROMPT_TEMPLATES: Record<ResearchableField, (lead: LeadShape) => string> = {
  contact_email: (lead) =>
    `Find the official primary contact email address for the Zambian business "${lead.company_name}" (website: ${lead.website || "unknown"}). Search their Contact Us / About Us pages, Facebook, LinkedIn, and Yellow Pages Zambia. Return ONLY {"value": "email@domain", "source": "..."} or {"value": null, "source": null}. Email must be from the company's own published source.`,
  phone: (lead) =>
    `Find the published phone number for "${lead.company_name}" in Zambia. Return {"value": "+260...", "source": "..."} or {"value": null, "source": null}.`,
  whatsapp: (lead) =>
    `Find the published WhatsApp number for "${lead.company_name}" in Zambia. Only if explicitly labeled as WhatsApp. Return {"value": "+260...", "source": "..."} or {"value": null, "source": null}.`,
  website: (lead) =>
    `Find the official website URL for "${lead.company_name}" in Zambia. Return {"value": "https://...", "source": "..."} or {"value": null, "source": null}.`,
  facebook: (lead) =>
    `Find the company's own Facebook page URL for "${lead.company_name}" in Zambia. Return {"value": "https://facebook.com/...", "source": "..."} or {"value": null, "source": null}.`,
  linkedin: (lead) =>
    `Find the company's own LinkedIn page URL for "${lead.company_name}" in Zambia. Return {"value": "https://linkedin.com/company/...", "source": "..."} or {"value": null, "source": null}.`,
  instagram: (lead) =>
    `Find the company's Instagram URL for "${lead.company_name}" in Zambia. Return {"value": "https://instagram.com/...", "source": "..."} or {"value": null, "source": null}.`,
};

const FIELD_KEYS = Object.keys(PROMPT_TEMPLATES) as ResearchableField[];

// Per-instance cost guard for the paid OpenRouter call (serverless instances
// each keep their own counter, so this is a soft cap, not a global one).
const RL_WINDOW_MS = 60_000;
const RL_MAX_PER_WINDOW = 12;
const RL_MAX_PER_HOUR = 120;
const callTimes: number[] = [];

function rateLimited(): boolean {
  const now = Date.now();
  while (callTimes.length && now - callTimes[0] > 60 * 60_000) callTimes.shift();
  const lastMinute = callTimes.filter((t) => now - t < RL_WINDOW_MS).length;
  if (lastMinute >= RL_MAX_PER_WINDOW || callTimes.length >= RL_MAX_PER_HOUR) return true;
  callTimes.push(now);
  return false;
}

/** Strip control chars/quotes/newlines and cap length before interpolating DB text into a prompt. */
function promptSafe(v: string | null | undefined, max = 120): string {
  return (v ?? "").replace(/[\u0000-\u001f"\\]/g, " ").slice(0, max).trim();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validate/normalise the model's answer per field; null = reject. */
function validateValue(field: ResearchableField, raw: string): string | null {
  const v = raw.trim();
  if (!v || v.length > 300 || /[\u0000-\u001f]/.test(v)) return null;
  switch (field) {
    case "contact_email": {
      const e = v.toLowerCase();
      return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
    }
    case "phone":
    case "whatsapp":
      return /^\+?[0-9][0-9 ()\-.]{5,24}$/.test(v) ? v : null;
    case "website":
      return sanitizeHttpUrl(v);
    default: {
      const u = sanitizeHttpUrl(v);
      if (!u) return null;
      const host = new URL(u).hostname.toLowerCase().replace(/^www\./, "");
      const allowed: Record<string, string[]> = {
        facebook: ["facebook.com", "fb.com", "m.facebook.com"],
        linkedin: ["linkedin.com"],
        instagram: ["instagram.com"],
      };
      return (allowed[field] ?? []).some((d) => host === d || host.endsWith("." + d)) ? u : null;
    }
  }
}

function isResearchableField(v: unknown): v is ResearchableField {
  return typeof v === "string" && (FIELD_KEYS as string[]).includes(v);
}

export async function POST(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const leadId = Number(body?.leadId);
  const field = body?.field;
  const mode = body?.mode === "replace" ? "replace" : "find";

  if (!Number.isSafeInteger(leadId) || leadId <= 0 || !isResearchableField(field)) {
    return NextResponse.json({ error: "Invalid leadId or field" }, { status: 400 });
  }

  const orKey = process.env.OPENROUTER_API_KEY;
  if (!orKey) {
    return NextResponse.json({ error: "Research is not configured" }, { status: 500 });
  }

  const sb = getServiceClient();
  const { data: lead, error: fetchErr } = await sb
    .from("company_cold_leads")
    .select("id, company_name, trading_name, website, notes")
    .eq("id", leadId)
    .maybeSingle();

  if (fetchErr) {
    console.error("research-lead-field: lead fetch failed", fetchErr.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  // Checked after auth + lead lookup so only real, authorised, paid calls count.
  if (rateLimited()) {
    return NextResponse.json(
      { error: "Too many research requests. Wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  const l = lead as LeadShape;
  const prompt = PROMPT_TEMPLATES[field]({
    ...l,
    company_name: promptSafe(l.company_name),
    trading_name: promptSafe(l.trading_name),
    website: promptSafe(l.website, 200) || null,
  });

  let sonarJson: { choices?: Array<{ message?: { content?: string } }> };
  try {
    const sonar = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${orKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://leads.vergeo.company",
        "X-Title": "Convergeo Lead Portal",
      },
      body: JSON.stringify({
        model: "perplexity/sonar",
        messages: [
          {
            role: "user",
            content: prompt + " Reply with ONLY a single JSON object — no prose.",
          },
        ],
        temperature: 0.1,
        max_tokens: 300,
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!sonar.ok) {
      console.error("research-lead-field: upstream HTTP", sonar.status);
      return NextResponse.json({ error: `Research provider error (${sonar.status})` }, { status: 502 });
    }
    sonarJson = await sonar.json();
  } catch (e) {
    console.error("research-lead-field: upstream request failed", (e as Error).message);
    return NextResponse.json({ error: "Research request failed or timed out" }, { status: 502 });
  }

  const content = sonarJson?.choices?.[0]?.message?.content || "";
  const match = content.match(/\{[\s\S]*\}/);
  if (!match) {
    return NextResponse.json({ error: "No JSON in Sonar response" }, { status: 502 });
  }

  let parsed: { value?: string | null; source?: string | null };
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    return NextResponse.json({ error: "Failed to parse Sonar JSON" }, { status: 502 });
  }

  const rawValue = typeof parsed.value === "string" ? parsed.value.trim() : "";
  if (!rawValue) {
    return NextResponse.json(
      { error: "Sonar found nothing for this field" },
      { status: 404 }
    );
  }
  const newValue = validateValue(field, rawValue);
  if (!newValue) {
    return NextResponse.json(
      { error: "Research returned a value that failed validation" },
      { status: 422 }
    );
  }
  const source =
    typeof parsed.source === "string"
      ? parsed.source.replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, 200) || null
      : null;

  const patch: Record<string, unknown> = {
    [field]: newValue,
    last_enriched_at: new Date().toISOString(),
  };
  if (field === "contact_email") {
    patch.email_verification_status = null;
  }

  const noteLine = `[${mode === "replace" ? "Replace" : "Research"} ${new Date()
    .toISOString()
    .slice(0, 10)}] ${field}: ${newValue}${
    source ? " (source: " + source + ")" : ""
  }`;
  patch.notes = lead.notes ? `${lead.notes}\n\n${noteLine}` : noteLine;

  const { error: updateErr } = await sb
    .from("company_cold_leads")
    .update(patch)
    .eq("id", leadId);

  if (updateErr) {
    console.error("research-lead-field: update failed", updateErr.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    field,
    value: newValue,
    source,
  });
}

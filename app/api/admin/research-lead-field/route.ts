import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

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

  if (!Number.isFinite(leadId) || !isResearchableField(field)) {
    return NextResponse.json({ error: "Invalid leadId or field" }, { status: 400 });
  }

  const orKey = process.env.OPENROUTER_API_KEY;
  if (!orKey) {
    return NextResponse.json({ error: "OPENROUTER_API_KEY missing" }, { status: 500 });
  }

  const sb = getServiceClient();
  const { data: lead, error: fetchErr } = await sb
    .from("company_cold_leads")
    .select("id, company_name, trading_name, website, notes")
    .eq("id", leadId)
    .maybeSingle();

  if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const prompt = PROMPT_TEMPLATES[field](lead as LeadShape);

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
    });
    if (!sonar.ok) {
      const text = await sonar.text().catch(() => "");
      return NextResponse.json(
        { error: `Sonar HTTP ${sonar.status}: ${text.slice(0, 200)}` },
        { status: 502 }
      );
    }
    sonarJson = await sonar.json();
  } catch (e) {
    return NextResponse.json(
      { error: `Sonar request failed: ${(e as Error).message}` },
      { status: 502 }
    );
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

  const newValue = typeof parsed.value === "string" ? parsed.value.trim() : "";
  if (!newValue) {
    return NextResponse.json(
      { error: "Sonar found nothing for this field" },
      { status: 404 }
    );
  }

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
    parsed.source ? " (source: " + parsed.source + ")" : ""
  }`;
  patch.notes = lead.notes ? `${lead.notes}\n\n${noteLine}` : noteLine;

  const { error: updateErr } = await sb
    .from("company_cold_leads")
    .update(patch)
    .eq("id", leadId);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    field,
    value: newValue,
    source: parsed.source ?? null,
  });
}

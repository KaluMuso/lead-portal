import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, access_token, company_name, trading_name, summary, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, pipeline_status, email_verification_status, email1_subject, email1_body, whatsapp_body, last_enriched_at, created_at, sent_at"
    )
    .eq("id", numericId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ lead: data });
}

// Fields the admin may edit from the portal. Everything else on the row stays
// owned by the n8n LIE workflows.
const EDITABLE_FIELDS = [
  "company_name",
  "trading_name",
  "contact_email",
  "phone",
  "whatsapp",
  "website",
  "facebook",
  "sector",
  "primary_city",
  "primary_province",
  "summary",
  "conversion_trigger",
  "personalized_hook",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  const changedFields: string[] = [];
  for (const field of EDITABLE_FIELDS) {
    if (!(field in body)) continue;
    const raw = body[field];
    if (raw !== null && typeof raw !== "string") {
      return NextResponse.json({ error: `${field} must be a string or null` }, { status: 400 });
    }
    let value: string | null = typeof raw === "string" ? raw.trim() : null;
    if (value === "") value = null;
    if (field === "contact_email" && value) {
      value = value.toLowerCase();
      if (!EMAIL_RE.test(value)) {
        return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
      }
    }
    patch[field] = value;
    changedFields.push(field);
  }

  const restartOutreach = body.restart_outreach === true;
  if (changedFields.length === 0 && !restartOutreach) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const sb = getServiceClient();

  const { data: existing, error: fetchErr } = await sb
    .from("company_cold_leads")
    .select("id, notes, contact_email")
    .eq("id", numericId)
    .maybeSingle();
  if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const emailChanged =
    "contact_email" in patch && patch.contact_email !== existing.contact_email;

  if (restartOutreach) {
    // Same semantics as /api/admin/reactivate-lead: back to the approval queue,
    // email re-verified from scratch.
    patch.pipeline_status = "awaiting_approval";
    patch.email_verification_status = null;
  } else if (emailChanged) {
    // A new email always needs re-verification even without a full restart.
    patch.email_verification_status = null;
  }

  const noteLine = `[Edited ${new Date().toISOString().slice(0, 10)}] ${
    changedFields.length ? `fields: ${changedFields.join(", ")}` : "no field changes"
  }${restartOutreach ? "; outreach restarted" : ""}`;
  patch.notes = existing.notes ? `${existing.notes}\n\n${noteLine}` : noteLine;

  const { error: updateErr } = await sb
    .from("company_cold_leads")
    .update(patch)
    .eq("id", numericId);
  if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });

  if (restartOutreach) {
    // Same optional n8n hook the reactivate flow uses.
    const webhook = process.env.N8N_REACTIVATE_WEBHOOK_URL;
    if (webhook) {
      try {
        await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: numericId }),
        });
      } catch {
        // optional webhook — still return ok
      }
    }
  }

  return NextResponse.json({ ok: true, restarted: restartOutreach });
}

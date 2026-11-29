import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { sanitizeHttpUrl } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const N8N_WEBHOOK = process.env.N8N_MANUAL_LEAD_WEBHOOK || "";

type Body = {
  company_name?: string;
  trading_name?: string;
  contact_email?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  facebook?: string;
  address?: string;
  primary_city?: string;
  primary_province?: string;
  sector?: string;
  organization_type?: string;
  notes?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_LEN = 300;
const trim = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, MAX_LEN) : "");
const trimOrNull = (v: unknown) => {
  const s = trim(v);
  return s ? s : null;
};

export async function POST(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  if (typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const company_name = trim(body.company_name);
  if (!company_name) {
    return NextResponse.json({ error: "company_name required" }, { status: 400 });
  }

  const websiteRaw = trim(body.website);
  const facebookRaw = trim(body.facebook);
  const website = websiteRaw ? sanitizeHttpUrl(websiteRaw) : null;
  const facebook = facebookRaw ? sanitizeHttpUrl(facebookRaw) : null;
  if (websiteRaw && !website) {
    return NextResponse.json({ error: "Invalid website URL" }, { status: 400 });
  }
  if (facebookRaw && !facebook) {
    return NextResponse.json({ error: "Invalid facebook URL" }, { status: 400 });
  }

  const slug = company_name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const lead_key = `${slug || "lead"}_manual_${Date.now()}`;

  const email = trim(body.contact_email).toLowerCase();
  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }
  const noteBody = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "";
  const noteLine = noteBody
    ? `[Manual entry ${new Date().toISOString().slice(0, 10)}] ${noteBody}`
    : null;

  const sb = getServiceClient();

  const { data, error } = await sb
    .from("company_cold_leads")
    .insert({
      lead_key,
      company_name,
      trading_name: trimOrNull(body.trading_name),
      contact_email: email || null,
      phone: trimOrNull(body.phone),
      whatsapp: trimOrNull(body.whatsapp),
      website,
      facebook,
      address: trimOrNull(body.address),
      primary_city: trimOrNull(body.primary_city),
      primary_province: trimOrNull(body.primary_province),
      sector: trim(body.sector) || "other",
      organization_type: trim(body.organization_type) || "Ltd",
      pipeline_status: "manual_pending",
      notes: noteLine,
    })
    .select("id, access_token, lead_key")
    .single();

  if (error) {
    console.error("add-lead-manual: insert failed", error.message);
    return NextResponse.json({ error: "Could not create lead" }, { status: 500 });
  }

  if (N8N_WEBHOOK) {
    try {
      await fetch(N8N_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.id, lead_key: data.lead_key }),
        signal: AbortSignal.timeout(8000),
      });
    } catch (e) {
      console.error("n8n manual-lead webhook failed", e);
    }
  }

  return NextResponse.json({ ok: true, id: data.id, lead_key: data.lead_key });
}

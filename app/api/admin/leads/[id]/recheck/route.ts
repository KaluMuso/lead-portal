import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  contact_email?: string;
  phone?: string;
  whatsapp?: string;
};

const allowed = ["contact_email", "phone", "whatsapp"] as const;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  for (const k of allowed) {
    if (body[k] !== undefined) {
      const v = String(body[k]).trim();
      patch[k] = v || null;
    }
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "no fields to update" }, { status: 400 });
  }

  const sb = getServiceClient();

  // Read current recheck_count so we increment server-side without trusting the client
  const { data: existing, error: fetchErr } = await sb
    .from("company_cold_leads")
    .select("recheck_count")
    .eq("id", numericId)
    .maybeSingle();

  if (fetchErr) {
    console.error("lead recheck fetch failed", fetchErr.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  if (!existing) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const nowIso = new Date().toISOString();
  patch.email_verification_status = null;
  patch.email_verified_at = null;
  patch.pipeline_status = "pending_recheck";
  patch.sent_at = null;
  patch.followup_sent_at = null;
  patch.followup_skipped_at = null;
  patch.bounce_reason = null;
  patch.whatsapp_sent_at = null;
  patch.whatsapp_delivery_status = null;
  patch.recheck_count = (existing.recheck_count ?? 0) + 1;
  patch.last_recheck_at = nowIso;
  patch.updated_at = nowIso;

  const { error } = await sb
    .from("company_cold_leads")
    .update(patch)
    .eq("id", numericId);

  if (error) {
    console.error("lead recheck update failed", error.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

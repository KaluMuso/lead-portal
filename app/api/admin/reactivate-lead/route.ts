import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  const contact_email =
    typeof body?.contact_email === "string" ? body.contact_email.trim().slice(0, 254) : undefined;
  const whatsapp =
    typeof body?.whatsapp === "string" ? body.whatsapp.trim().slice(0, 40) : undefined;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "valid id required" }, { status: 400 });
  }
  if (contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact_email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const sb = getServiceClient();

  const { data: existing, error: fetchErr } = await sb
    .from("company_cold_leads")
    .select("notes")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) {
    console.error("reactivate-lead fetch failed", fetchErr.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  if (!existing) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const noteLine = `[Reactivated ${new Date().toISOString().slice(0, 10)}] Manual research; new email: ${contact_email?.trim() || "(unchanged)"}; whatsapp: ${whatsapp?.trim() || "(unchanged)"}`;
  const nextNotes = existing.notes ? `${existing.notes}\n\n${noteLine}` : noteLine;

  const patch: Record<string, unknown> = {
    pipeline_status: "awaiting_approval",
    email_verification_status: null,
    notes: nextNotes,
  };

  if (contact_email?.trim()) {
    patch.contact_email = contact_email.trim().toLowerCase();
  }
  if (whatsapp?.trim()) {
    patch.whatsapp = whatsapp.trim();
  }

  const { error } = await sb.from("company_cold_leads").update(patch).eq("id", id);

  if (error) {
    console.error("reactivate-lead update failed", error.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  const webhook = process.env.N8N_REACTIVATE_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      // optional webhook — still return ok
    }
  }

  return NextResponse.json({ ok: true });
}

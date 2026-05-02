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
  const id = body?.id as number | undefined;
  const contact_email = body?.contact_email as string | undefined;
  const whatsapp = body?.whatsapp as string | undefined;

  if (id === undefined || id === null) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const sb = getServiceClient();

  const { data: existing, error: fetchErr } = await sb
    .from("company_cold_leads")
    .select("notes")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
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

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const webhook = process.env.N8N_REACTIVATE_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch {
      // optional webhook — still return ok
    }
  }

  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { parseCsv, planImport } from "@/lib/prospects/import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CSV_BYTES = 2_000_000;
const CHUNK = 200;

/**
 * POST { campaign: string, csv: string, confirm?: boolean }
 * Without confirm: returns a preview (counts + skip reasons) and writes nothing.
 * With confirm: inserts new prospects, updates research fields of existing ones.
 * Never touches status / next step / notes written by a human, never re-sets a cleared hold.
 */
export async function POST(req: NextRequest) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json().catch(() => null);
    const campaign = typeof body?.campaign === "string" ? body.campaign.trim().slice(0, 80) : "";
    const csv = typeof body?.csv === "string" ? body.csv : "";
    if (!campaign) return NextResponse.json({ error: "campaign name required" }, { status: 400 });
    if (!csv || csv.length > MAX_CSV_BYTES) return NextResponse.json({ error: "csv missing or too large (max 2MB)" }, { status: 400 });

    const sb = getServiceClient();
    const oo = await sb.from("prospect_optouts").select("email,phone");
    if (oo.error) return apiErrorResponse(oo.error);
    const emails = new Set((oo.data ?? []).map((o) => (o.email as string | null)?.toLowerCase()).filter((x): x is string => !!x));
    const phones = new Set((oo.data ?? []).map((o) => (o.phone as string | null)?.slice(-9)).filter((x): x is string => !!x));
    const plan = planImport(parseCsv(csv), { emails, phones });

    const camp = await sb.from("prospect_campaigns").select("id").eq("name", campaign).maybeSingle();
    if (camp.error) return apiErrorResponse(camp.error);
    let existingKeys = new Set<string>();
    if (camp.data) {
      const ex = await sb.from("vendor_prospects").select("dedupe_key").eq("campaign_id", camp.data.id).limit(5000);
      if (ex.error) return apiErrorResponse(ex.error);
      existingKeys = new Set((ex.data ?? []).map((r) => r.dedupe_key as string));
    }
    const toUpdate = plan.rows.filter((r) => existingKeys.has(r.dedupe_key));
    const toInsert = plan.rows.filter((r) => !existingKeys.has(r.dedupe_key));
    const skippedByReason = plan.skipped.reduce<Record<string, number>>((a, s) => ((a[s.reason] = (a[s.reason] ?? 0) + 1), a), {});
    const summary = {
      new: toInsert.length,
      updated: toUpdate.length,
      skipped: plan.skipped.length,
      skippedByReason,
      skippedRows: plan.skipped.slice(0, 50),
      duplicatesInFile: plan.duplicatesInFile,
      holds: toInsert.filter((r) => r.hold_note).length,
    };
    if (body?.confirm !== true) return NextResponse.json({ preview: true, ...summary });

    let campaignId = camp.data?.id as number | undefined;
    if (!campaignId) {
      const c = await sb.from("prospect_campaigns").insert({ name: campaign }).select("id").single();
      if (c.error) return apiErrorResponse(c.error);
      campaignId = c.data.id as number;
    }
    const batch = `import-${new Date().toISOString()}`;
    for (let i = 0; i < toInsert.length; i += CHUNK) {
      const chunk = toInsert.slice(i, i + CHUNK).map((r) => ({ ...r, campaign_id: campaignId, import_batch_id: batch }));
      const ins = await sb.from("vendor_prospects").insert(chunk).select("id");
      if (ins.error) return apiErrorResponse(ins.error);
      await sb.from("prospect_events").insert((ins.data ?? []).map((r) => ({ prospect_id: r.id, kind: "import", detail: batch })));
    }
    for (const r of toUpdate) {
      const { dedupe_key, hold_note, ...research } = r;
      const up = await sb.from("vendor_prospects").update({ ...research, import_batch_id: batch, updated_at: new Date().toISOString() }).eq("campaign_id", campaignId).eq("dedupe_key", dedupe_key);
      if (up.error) return apiErrorResponse(up.error);
    }
    return NextResponse.json({ preview: false, campaignId, ...summary });
  } catch (e) {
    return apiErrorResponse(e);
  }
}

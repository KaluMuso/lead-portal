import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BULK_IDS = 500;
const ALLOWED = new Set(["skipped", "awaiting_approval"]);

export async function POST(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const ids = body?.ids as unknown;
  const pipeline_status = body?.pipeline_status as string | undefined;

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "ids array required" }, { status: 400 });
  }
  if (!pipeline_status || !ALLOWED.has(pipeline_status)) {
    return NextResponse.json(
      { error: "pipeline_status must be skipped or awaiting_approval" },
      { status: 400 }
    );
  }

  if (ids.length > MAX_BULK_IDS) {
    return NextResponse.json({ error: `Too many ids (max ${MAX_BULK_IDS})` }, { status: 400 });
  }
  const numericIds = Array.from(
    new Set(ids.map((id) => Number(id)).filter((n) => Number.isSafeInteger(n) && n > 0))
  );
  if (numericIds.length === 0) {
    return NextResponse.json({ error: "no valid ids" }, { status: 400 });
  }

  const sb = getServiceClient();
  const { error } = await sb
    .from("company_cold_leads")
    .update({ pipeline_status })
    .in("id", numericIds);

  if (error) {
    console.error("bulk lead update failed", error.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, updated: numericIds.length });
}

import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { computeHealth, type PipelineHealthResponse } from "@/lib/pipeline-health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TABLE = "company_cold_leads";

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sb = getServiceClient();

    const latest = async (col: string) => {
      const { data, error } = await sb
        .from(TABLE)
        .select(col)
        .not(col, "is", null)
        .order(col, { ascending: false, nullsFirst: false })
        .limit(1);
      if (error) throw error;
      const row = (data as unknown as Array<Record<string, string | null>> | null)?.[0];
      return row?.[col] ?? null;
    };

    const count = async (status: string) => {
      const { count: c, error } = await sb
        .from(TABLE)
        .select("id", { count: "exact", head: true })
        .eq("pipeline_status", status);
      if (error) throw error;
      return c ?? 0;
    };

    const [
      lastEnrichedAt,
      lastSentAt,
      lastCreatedAt,
      lastRepliedAt,
      awaitingApproval,
      pendingRecheck,
    ] = await Promise.all([
      latest("last_enriched_at"),
      latest("sent_at"),
      latest("created_at"),
      latest("replied_at"),
      count("awaiting_approval"),
      count("pending_recheck"),
    ]);

    const { status, daysSinceActivity } = computeHealth(lastEnrichedAt, lastSentAt);
    const body: PipelineHealthResponse = {
      status,
      lastEnrichedAt,
      lastSentAt,
      lastCreatedAt,
      lastRepliedAt,
      awaitingApproval,
      pendingRecheck,
      daysSinceActivity,
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch {
    // Network failure, paused project, or any Supabase error: report as unreachable.
    return NextResponse.json({ status: "db_unreachable" }, { status: 503 });
  }
}

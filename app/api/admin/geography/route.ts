import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { fetchAllRows } from "@/lib/fetch-all";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Provincial boundaries — Zambia (approximate hub positions % for SVG bubbles). */
const ZM_PROVINCES: Array<{ code: string; name: string; x: number; y: number }> = [
  { code: "02", name: "Central", x: 52, y: 42 },
  { code: "08", name: "Copperbelt", x: 38, y: 28 },
  { code: "03", name: "Eastern", x: 72, y: 48 },
  { code: "04", name: "Luapula", x: 58, y: 22 },
  { code: "09", name: "Lusaka", x: 48, y: 58 },
  { code: "10", name: "Muchinga", x: 62, y: 35 },
  { code: "05", name: "Northern", x: 58, y: 18 },
  { code: "06", name: "North-Western", x: 28, y: 38 },
  { code: "07", name: "Southern", x: 42, y: 72 },
  { code: "01", name: "Western", x: 22, y: 52 },
];

async function handle(_req: NextRequest) {
  if (!(await verifyAdmin(_req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();
  const { data, error } = await fetchAllRows<{
    primary_province: string | null;
    primary_city: string | null;
    digital_score: number | null;
  }>(() =>
    sb
      .from("company_cold_leads")
      .select("primary_province, primary_city, digital_score")
      .order("id", { ascending: true })
  );

  if (error) return apiErrorResponse(error);

  const rows = data;

  const provinceCounts = new Map<string, { count: number; scoreSum: number; scoreN: number }>();
  for (const r of rows) {
    const p = r.primary_province?.trim() || "";
    if (!p) continue;
    if (!provinceCounts.has(p)) {
      provinceCounts.set(p, { count: 0, scoreSum: 0, scoreN: 0 });
    }
    const g = provinceCounts.get(p)!;
    g.count += 1;
    if (typeof r.digital_score === "number") {
      g.scoreSum += r.digital_score;
      g.scoreN += 1;
    }
  }

  const cityAgg = new Map<string, { count: number; scoreSum: number; scoreN: number }>();
  for (const r of rows) {
    const c = r.primary_city?.trim() || "";
    if (!c) continue;
    if (!cityAgg.has(c)) cityAgg.set(c, { count: 0, scoreSum: 0, scoreN: 0 });
    const g = cityAgg.get(c)!;
    g.count += 1;
    if (typeof r.digital_score === "number") {
      g.scoreSum += r.digital_score;
      g.scoreN += 1;
    }
  }

  const cities = Array.from(cityAgg.entries())
    .map(([city, v]) => ({
      city,
      count: v.count,
      avgScore: v.scoreN ? Math.round((v.scoreSum / v.scoreN) * 10) / 10 : null,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 25);

  const present = new Set(
    Array.from(provinceCounts.keys()).map((k) => k.toLowerCase())
  );
  const provinceCoverageGaps = ZM_PROVINCES.filter(
    (zp) => ![...present].some((p) => zp.name.toLowerCase().includes(p) || p.includes(zp.name.toLowerCase()))
  ).map((z) => z.name);

  const maxProv = Math.max(1, ...Array.from(provinceCounts.values()).map((v) => v.count));
  const mapBubbles = ZM_PROVINCES.map((z) => {
    const entry = [...provinceCounts.entries()].find(
      ([name]) =>
        name.toLowerCase() === z.name.toLowerCase() ||
        name.toLowerCase().includes(z.name.toLowerCase().slice(0, 4))
    );
    const count = entry ? entry[1].count : 0;
    const r = 6 + (count / maxProv) * 22;
    return { ...z, count, r: Math.min(28, Math.max(6, r)) };
  });

  return NextResponse.json({
    provinces: Array.from(provinceCounts.entries()).map(([name, v]) => ({
      name,
      count: v.count,
      avgScore: v.scoreN ? Math.round((v.scoreSum / v.scoreN) * 10) / 10 : null,
    })),
    cities,
    provinceCoverageGaps,
    mapBubbles,
    generatedAt: new Date().toISOString(),
  });
}

export async function GET(_req: NextRequest) {
  try {
    return await handle(_req);
  } catch (e) {
    return apiErrorResponse(e);
  }
}

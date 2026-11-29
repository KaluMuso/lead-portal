import { ImageResponse } from "next/og";
import { fetchLeadByAccessToken, isValidAccessToken } from "@/lib/fetch-public-lead";
import type { NextRequest } from "next/server";

export const revalidate = 3600;

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();
  if (!token || !isValidAccessToken(token)) {
    return new Response("Invalid token", {
      status: 400,
      headers: { "Cache-Control": "public, s-maxage=3600" },
    });
  }

  const lead = await fetchLeadByAccessToken(token);
  if (!lead) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "#0d0d0d",
            color: "#fdf5f1",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 32,
          }}
        >
          Convergeo · Lead unavailable
        </div>
      ),
      {
        width: 1200,
        height: 630,
        status: 404,
        headers: { "Cache-Control": "public, s-maxage=300", "X-Robots-Tag": "noindex" },
      }
    );
  }

  const fullName = lead.trading_name || lead.company_name || "Your business";
  // Cap length so a pathological name can't blow up layout/render time.
  const name = fullName.length > 70 ? fullName.slice(0, 67) + "..." : fullName;
  const score = typeof lead.digital_score === "number" ? lead.digital_score : 0;
  const pct = Math.max(0, Math.min(1, score / 100));

  const r = 150;
  const stroke = 16;
  const c = 2 * Math.PI * r;
  const dash = pct * c;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background:
            "radial-gradient(circle at 12% 0%, rgba(205,92,52,0.24), transparent 48%), linear-gradient(180deg, #0d0d0d 0%, #131313 100%)",
          color: "#f5f5f5",
          padding: 72,
          position: "relative",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div
              style={{
                width: 74,
                height: 74,
                borderRadius: 18,
                background: "#cd5c34",
                display: "flex",
              }}
            />
            <span style={{ fontSize: 30, letterSpacing: "0.04em", fontWeight: 600 }}>CONVERGEO</span>
          </div>
          <span style={{ fontSize: 22, color: "#bdbdbd" }}>Lead Intelligence Engine</span>
        </div>

        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "space-between",
            gap: 64,
          }}
        >
          <div style={{ flexShrink: 1, maxWidth: 720 }}>
            <div style={{ fontSize: 74, fontWeight: 650, letterSpacing: "-0.03em", lineHeight: 1 }}>
              {name}
            </div>
            <div style={{ marginTop: 24, fontSize: 34, color: "#d9d9d9" }}>
              Digital readiness preview · Zambia
            </div>
          </div>

          <div style={{ marginRight: 24, flexShrink: 0 }}>
            <svg width={360} height={360} viewBox="0 0 380 380">
              <circle
                cx={190}
                cy={190}
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={stroke}
              />
              <circle
                cx={190}
                cy={190}
                r={r}
                fill="none"
                stroke="#cd5c34"
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${c}`}
                strokeLinecap="round"
                transform="rotate(-90 190 190)"
              />
              <text
                x={190}
                y={206}
                textAnchor="middle"
                fill="#fdf5f1"
                style={{ fontSize: 74, fontWeight: 650 }}
              >
                {score}
              </text>
              <text
                x={190}
                y={248}
                textAnchor="middle"
                fill="#b4b4b4"
                style={{ fontSize: 38 }}
              >
                /100
              </text>
            </svg>
          </div>
        </div>

        <div
          style={{
            fontSize: 27,
            color: "#cfcfcf",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: 28,
          }}
        >
          vergeo.company · Personalized lead profile
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        "X-Robots-Tag": "noindex",
      },
    }
  );
}

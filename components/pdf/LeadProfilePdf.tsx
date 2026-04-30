"use client";

import { Document, Page, Text, View, StyleSheet, Svg, Circle, G, Link } from "@react-pdf/renderer";
import { formatLongDate } from "@/lib/format";
import { displayUrl, normalizeExternalUrl } from "@/lib/url";
import type { Lead } from "@/lib/supabase";

const ORANGE = "#cd5c34";
const INK = "#1a1a1a";
const STONE = "#f7f7f6";
const MUTED = "#78716c";
const LINE = "#e7e5e4";

const styles = StyleSheet.create({
  page: {
    padding: 0,
    fontFamily: "Helvetica",
    color: INK,
    fontSize: 11,
    backgroundColor: "#ffffff",
  },
  brandBar: {
    backgroundColor: ORANGE,
    paddingHorizontal: 36,
    paddingVertical: 18,
    color: "#ffffff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandTitle: { fontSize: 14, fontFamily: "Helvetica-Bold", letterSpacing: 0.5 },
  brandSubtitle: { fontSize: 9, color: "rgba(255,255,255,0.85)" },
  body: { paddingHorizontal: 36, paddingVertical: 28, flexGrow: 1 },
  eyebrow: {
    fontSize: 9,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 1.4,
    fontFamily: "Helvetica-Bold",
  },
  h1: { fontSize: 26, fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 4, color: INK },
  h2: { fontSize: 14, fontFamily: "Helvetica-Bold", marginTop: 18, marginBottom: 6, color: INK },
  hSubtle: { fontSize: 11, color: MUTED, marginBottom: 18 },
  paragraph: { fontSize: 11, lineHeight: 1.55, color: INK, marginBottom: 6 },
  card: {
    border: `1pt solid ${LINE}`,
    borderRadius: 6,
    padding: 14,
    marginBottom: 12,
    backgroundColor: STONE,
  },
  accentCard: {
    border: `1pt solid ${LINE}`,
    borderLeftWidth: 4,
    borderLeftColor: ORANGE,
    borderRadius: 6,
    padding: 14,
    marginBottom: 12,
    backgroundColor: "#ffffff",
  },
  contactGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 4 },
  contactCell: { width: "50%", marginBottom: 8, paddingRight: 6 },
  contactLabel: { fontSize: 8.5, color: MUTED, textTransform: "uppercase", letterSpacing: 1 },
  contactValue: { fontSize: 10.5, color: INK, marginTop: 2 },
  contactMissing: { fontSize: 10.5, color: MUTED, marginTop: 2, fontStyle: "italic" },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    marginBottom: 0,
    minHeight: 20,
  },
  scoreLabel: { width: 140, fontSize: 10, color: MUTED },
  scoreTrack: { flex: 1, height: 8, backgroundColor: LINE, borderRadius: 4, marginHorizontal: 10 },
  scoreFill: { height: 8, backgroundColor: ORANGE, borderRadius: 4 },
  scoreValue: { width: 56, textAlign: "right", fontSize: 10, color: INK },
  bulletRow: { flexDirection: "row", marginBottom: 6 },
  bulletDot: { width: 12, color: ORANGE, fontFamily: "Helvetica-Bold" },
  bulletText: { flex: 1, fontSize: 11, lineHeight: 1.5, color: INK },
  footer: {
    paddingHorizontal: 36,
    paddingTop: 14,
    paddingBottom: 22,
    borderTop: `1pt solid ${LINE}`,
    color: MUTED,
    fontSize: 9,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pageNumber: { color: MUTED, fontSize: 9 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  pill: {
    fontSize: 9,
    backgroundColor: "#ffffff",
    border: `1pt solid ${LINE}`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    color: MUTED,
  },
  small: { fontSize: 9, color: MUTED },
});

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <View style={styles.scoreRow}>
      <Text style={styles.scoreLabel}>{label}</Text>
      <View style={styles.scoreTrack}>
        <View style={[styles.scoreFill, { width: `${pct * 100}%` }]} />
      </View>
      <Text style={styles.scoreValue}>
        {value} / {max}
      </Text>
    </View>
  );
}

function RadialScore({ value, max = 100 }: { value: number; max?: number }) {
  const radius = 38;
  const circ = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, value / max));
  const offset = circ * (1 - pct);
  return (
    <Svg width={100} height={100}>
      <G transform="translate(50,50) rotate(-90)">
        <Circle cx={0} cy={0} r={radius} stroke={LINE} strokeWidth={8} fill="none" />
        <Circle
          cx={0}
          cy={0}
          r={radius}
          stroke={ORANGE}
          strokeWidth={8}
          fill="none"
          strokeDasharray={`${circ - offset} ${offset}`}
          strokeLinecap="round"
        />
      </G>
      <Text
        x={50}
        y={56}
        style={{ fontSize: 18, fontFamily: "Helvetica-Bold", color: INK, textAlign: "center" } as Record<string, unknown>}
      >
        {value}
      </Text>
    </Svg>
  );
}

function BrandBar({ subtitle }: { subtitle?: string }) {
  return (
    <View style={styles.brandBar} fixed>
      <View>
        <Text style={styles.brandTitle}>Convergeo</Text>
        <Text style={styles.brandSubtitle}>Lead Intelligence Engine</Text>
      </View>
      {subtitle && (
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.brandSubtitle}>{subtitle}</Text>
          <Text style={[styles.brandSubtitle, { marginTop: 2 }]}>vergeo.company</Text>
        </View>
      )}
      {!subtitle && (
        <View>
          <Text style={styles.brandSubtitle}>vergeo.company</Text>
        </View>
      )}
    </View>
  );
}

function FooterBar() {
  return (
    <View style={styles.footer} fixed>
      <Text>Convergeo · Lusaka, Zambia · convergeozambia@gmail.com</Text>
      <Text
        style={styles.pageNumber}
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  );
}

export interface LeadProfilePdfProps {
  lead: Lead;
}

export function LeadProfilePdf({ lead }: LeadProfilePdfProps) {
  const generated = formatLongDate(new Date());

  let breakdown: Record<string, number> = {};
  try {
    if (typeof lead.scoring_breakdown === "string") {
      breakdown = JSON.parse(lead.scoring_breakdown);
    } else if (lead.scoring_breakdown && typeof lead.scoring_breakdown === "object") {
      breakdown = lead.scoring_breakdown as Record<string, number>;
    }
  } catch {
    breakdown = {};
  }

  const score = typeof lead.digital_score === "number" ? lead.digital_score : 0;
  const sectorCity = [lead.sector?.replace(/[_-]+/g, " "), lead.primary_city]
    .filter(Boolean)
    .join(" · ");

  return (
    <Document
      title={`${lead.trading_name || lead.company_name || "Lead"} · Convergeo profile`}
      author="Convergeo"
      subject="Lead Intelligence profile"
      creator="Convergeo Lead Portal"
      producer="Convergeo Lead Portal"
    >
      {/* Page 1 — Cover */}
      <Page size="A4" style={styles.page}>
        <BrandBar subtitle={`Generated ${generated}`} />
        <View style={styles.body}>
          <Text style={styles.eyebrow}>Lead profile</Text>
          <Text style={styles.h1}>
            {lead.trading_name || lead.company_name || "Your business"}
          </Text>
          <Text style={styles.hSubtle}>{sectorCity || "Zambian business"}</Text>

          {lead.summary && (
            <View style={styles.accentCard}>
              <Text style={styles.eyebrow}>What we know</Text>
              <Text style={[styles.paragraph, { marginTop: 6 }]}>{lead.summary}</Text>
            </View>
          )}

          <Text style={styles.h2}>Contact details on file</Text>
          <View style={styles.card}>
            <View style={styles.contactGrid}>
              {[
                { label: "Email", value: lead.contact_email },
                { label: "Phone", value: lead.phone },
                { label: "WhatsApp", value: lead.whatsapp },
              ].map((row) => (
                <View key={row.label} style={styles.contactCell}>
                  <Text style={styles.contactLabel}>{row.label}</Text>
                  <Text style={styles.contactValue}>{row.value || "Not on file"}</Text>
                </View>
              ))}
              <View style={styles.contactCell}>
                <Text style={styles.contactLabel}>Website</Text>
                {normalizeExternalUrl(lead.website) ? (
                  <Link
                    src={normalizeExternalUrl(lead.website)!}
                    style={{ marginTop: 2, fontSize: 10.5, color: ORANGE }}
                  >
                    <Text>{displayUrl(lead.website)}</Text>
                  </Link>
                ) : (
                  <Text style={styles.contactMissing}>Not on file</Text>
                )}
              </View>
              {[
                { label: "Facebook", value: lead.facebook },
                { label: "Province", value: lead.primary_province },
              ].map((row) => (
                <View key={row.label} style={styles.contactCell}>
                  <Text style={styles.contactLabel}>{row.label}</Text>
                  <Text style={styles.contactValue}>{row.value || "Not on file"}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
        <FooterBar />
      </Page>

      {/* Page 2 — Digital readiness */}
      <Page size="A4" style={styles.page}>
        <BrandBar subtitle={`${lead.trading_name || lead.company_name || ""}`} />
        <View style={styles.body}>
          <Text style={styles.eyebrow}>Digital readiness</Text>
          <Text style={styles.h1}>How your business shows up online</Text>
          <Text style={styles.hSubtle}>
            We score Zambian businesses on five signals — website, social presence, lead capture,
            digital payments, and local search visibility.
          </Text>

          <View style={[styles.card, { flexDirection: "row", alignItems: "center" }]}>
            <RadialScore value={score} />
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={[styles.eyebrow, { color: ORANGE }]}>{lead.digital_maturity || "Score"}</Text>
              <Text style={[styles.paragraph, { fontSize: 12, marginTop: 4 }]}>
                {score} out of 100. Higher means better positioned to capture inbound interest from
                Google searches, WhatsApp click-to-chat, and Facebook discovery.
              </Text>
            </View>
          </View>

          <Text style={styles.h2}>Subscores</Text>
          <View style={styles.card}>
            <ScoreBar label="Website" value={Number(breakdown.website || 0)} max={30} />
            <ScoreBar label="Social" value={Number(breakdown.social || 0)} max={20} />
            <ScoreBar label="Lead capture" value={Number(breakdown.lead_capture || 0)} max={20} />
            <ScoreBar label="Payments" value={Number(breakdown.payments || 0)} max={20} />
            <ScoreBar label="Local signal" value={Number(breakdown.local_signal || 0)} max={10} />
          </View>
        </View>
        <FooterBar />
      </Page>

      {/* Page 3 — Gap + offer */}
      <Page size="A4" style={styles.page}>
        <BrandBar subtitle={`${lead.trading_name || lead.company_name || ""}`} />
        <View style={styles.body}>
          {lead.conversion_trigger && (
            <>
              <Text style={styles.eyebrow}>The gap we spotted</Text>
              <View style={styles.accentCard}>
                <Text style={styles.paragraph}>{lead.conversion_trigger}</Text>
                {lead.personalized_hook && (
                  <Text style={[styles.small, { marginTop: 8, fontStyle: "italic" }]}>
                    {lead.personalized_hook}
                  </Text>
                )}
              </View>
            </>
          )}

          <Text style={styles.h2}>What we&apos;d build for you</Text>
          <View style={styles.card}>
            <View style={styles.bulletRow}>
              <Text style={styles.bulletDot}>✓</Text>
              <Text style={styles.bulletText}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>3–5 day deployment</Text> of the Vergeo
                Instant-Connect WhatsApp bridge — turns your number into an inbox, autoresponder,
                and order tracker.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <Text style={styles.bulletDot}>✓</Text>
              <Text style={styles.bulletText}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>WhatsApp inbox + automation</Text> —
                catch every inquiry, route it to the right person, never lose a sale to a missed
                message.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <Text style={styles.bulletDot}>✓</Text>
              <Text style={styles.bulletText}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>Reporting that compiles itself</Text> —
                weekly summaries straight to your phone, no spreadsheet wrangling required.
              </Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: "#fff7f3", borderColor: ORANGE }]}>
            <Text style={[styles.eyebrow, { color: ORANGE }]}>Next step</Text>
            <Text style={[styles.paragraph, { marginTop: 6 }]}>
              Reply to the email we sent, or message us on WhatsApp. We&apos;ll show you what your
              setup would look like — no commitment, no upsell.
            </Text>
            <View style={styles.pillRow}>
              <Text style={styles.pill}>Email · convergeozambia@gmail.com</Text>
              <Text style={styles.pill}>Web · vergeo.company</Text>
            </View>
          </View>

          <Text style={[styles.small, { marginTop: 14 }]}>
            Convergeo is a registered Zambian business. We&apos;ve helped 30+ local companies put
            their day-to-day operations on rails — from manufacturing to NGOs to food &amp;
            beverage. This profile is generated from publicly available data; if anything is
            inaccurate, reply to fix it or have your record removed.
          </Text>
        </View>
        <FooterBar />
      </Page>
    </Document>
  );
}

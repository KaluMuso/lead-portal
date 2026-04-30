/** Short explanations shown when expanding a readiness subscore row. */
export function scoreBreakdownDetail(
  key: string,
  value: number,
  max: number
): string {
  const pct = max ? Math.round((value / max) * 100) : 0;
  switch (key) {
    case "website":
      return `Website (${value}/${max}) — Most buyers check you online before calling. Businesses that reach 80%+ here usually have fast mobile pages + clear CTAs — this profile suggests there is still room on speed and trust signals vs best-in-class SMEs. Investing here typically doubles inbound from search-focused buyers.`;
    case "social":
      return `Social (${value}/${max}) — You are at roughly ${pct}% of our social checklist (consistency + brand presence + WhatsApp linkage). Profiles that crack the top quartile consistently post locally relevant content weekly and route comments into WhatsApp.`;
    case "lead_capture":
      return `Lead capture (${value}/${max}) — Turning visitors into leads needs low-friction contact paths (tap-to-chat, short forms). Scores above 75% correlate with doubling qualified WhatsApp pings from organic traffic compared to brochure-only sites.`;
    case "payments":
      return `Payments (${value}/${max}) — Mobile-money checkout reduces drop-off sharply for Zambia’s card-light economy. Clearing 70%+ typically means checkout that includes MoMo / Airtel Money with clear confirmations.`;
    case "local_signal":
      return `Local signal (${value}/${max}) — Maps and directory consistency help people nearby discover you (“near me” searches). Profiles above 65% commonly have a claimed GBP / consistent NAP citations — good targets if you compete on locality.`;
    default:
      return `Score ${value}/${max} — Detailed scoring notes are coming soon for this pillar.`;
  }
}

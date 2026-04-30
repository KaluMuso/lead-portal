export type CaseStudy = {
  matchers: string[];
  company: string;
  headline: string;
  before: string;
  after: string;
  metric: string;
};

/** Match `matchers` as substrings against normalized sector (underscores → spaces). */
export const CASE_STUDIES: CaseStudy[] = [
  {
    matchers: ["agricultur", "farm", "crop", "livestock", "grain"],
    company: "Sample Farms Ltd · Eastern Province",
    headline: "Cut order intake from 3 days to 8 minutes",
    before: "Orders came in by phone — easy to lose, hard to track",
    after: "WhatsApp ordering bot + routing to dispatch. 3× order volume in 2 months.",
    metric: "+312% orders",
  },
  {
    matchers: ["retail", "wholesale", "merchant", "trading"],
    company: "Lusaka FMCG retailer · chain of 6 stores",
    headline: "One dashboard instead of WhatsApp spreadsheets",
    before: "Stock checks lived in chats; headquarters could not trust daily numbers.",
    after: "Inventory sync + approvals on mobile reduced shrink and restock misses.",
    metric: "-38% stock-outs",
  },
  {
    matchers: ["health", "medical", "pharma", "clinic", "diagnostic"],
    company: "Private clinic · Lusaka CBD",
    headline: "Bookings without drowning front desk phones",
    before: "Patients called non-stop — staff spent half their day confirming slots.",
    after: "Appointment flow + reminders cut no-shows and freed two daily staff hours.",
    metric: "+27% throughput",
  },
  {
    matchers: ["manufacturing", "industrial", "construction", "logistics"],
    company: "Light manufacturer · Ndola corridor",
    headline: "Client quotes that actually close faster",
    before: "Custom quotes lived in scattered PDFs; follow-up dropped after day two.",
    after: "Templated quoting + tracked follow-ups shaved days off close times.",
    metric: "+19% quote win-rate",
  },
];

export const DEFAULT_CASE_STUDY: Omit<CaseStudy, "matchers"> = {
  company: "Growth-focused SMEs across Zambia",
  headline: "From scattered tools to revenue you can steer",
  before: "Leads and orders lived in chats, spreadsheets, or single-user tools.",
  after: "Convergeo aligns site, WhatsApp workflows, and light automation so outreach becomes repeatable.",
  metric: "Across 30+ Zambia launches since 2021",
};

export type ResolvedCaseStudy = Omit<CaseStudy, "matchers"> & {
  matchedSector: boolean;
  matchLabel: string;
};

export function resolvedCaseStudy(sector: string | null): ResolvedCaseStudy {
  if (!sector?.trim()) {
    return {
      ...DEFAULT_CASE_STUDY,
      matchedSector: false,
      matchLabel: "Built for Zambia",
    };
  }

  const norm = sector.toLowerCase().replace(/[_\-]+/g, " ").trim();
  let bestScore = -1;
  let best: CaseStudy | null = null;

  for (const cs of CASE_STUDIES) {
    for (const m of cs.matchers) {
      if (norm.includes(m)) {
        const score = m.length;
        if (score > bestScore) {
          bestScore = score;
          best = cs;
        }
      }
    }
  }

  if (!best) {
    return {
      ...DEFAULT_CASE_STUDY,
      matchedSector: false,
      matchLabel: "Built for Zambia",
    };
  }

  const { matchers: _m, ...rest } = best;
  return {
    ...rest,
    matchedSector: true,
    matchLabel: "Comparable sector story",
  };
}

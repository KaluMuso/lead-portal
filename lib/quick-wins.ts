export type QuickWinKey = "website" | "social" | "lead_capture" | "payments" | "local_signal";

const MAX_BY_KEY: Record<QuickWinKey, number> = {
  website: 30,
  social: 20,
  lead_capture: 20,
  payments: 20,
  local_signal: 10,
};

export const QUICK_WINS: Record<
  QuickWinKey,
  { title: string; impact: string; effort: string }
> = {
  website: {
    title: "Get a fast, mobile-friendly website live",
    impact: "Customers can find you on Google and trust you instantly",
    effort: "5–7 days · K3,500 starter package",
  },
  social: {
    title: "Set up a Facebook Business page with real posts",
    impact: "Reach the 4M+ Zambians active on Facebook daily",
    effort: "2 days · we set it up + train one of your team",
  },
  lead_capture: {
    title: "Add a WhatsApp button + contact form to your site",
    impact: "Convert curious visitors into conversations in seconds",
    effort: "1 day · K800 add-on",
  },
  payments: {
    title: "Add MTN MoMo + Airtel Money checkout",
    impact: "Sell to customers who don't have cards or bank apps",
    effort: "3 days · K1,500 + 1.5% per transaction",
  },
  local_signal: {
    title: "Claim your Google Business Profile",
    impact: "Show up on Google Maps when locals search your sector",
    effort: "Half a day · K500",
  },
};

/** Three keys with lowest score as a fraction of their max (worst performers first). */
export function worstQuickWinKeys(breakdown: Record<string, number>): QuickWinKey[] {
  const keys = Object.keys(MAX_BY_KEY) as QuickWinKey[];
  const scored = keys.map((key) => {
    const raw = breakdown[key];
    const value = typeof raw === "number" ? raw : Number(raw ?? 0) || 0;
    const max = MAX_BY_KEY[key];
    const ratio = max > 0 ? value / max : 0;
    return { key, ratio };
  });
  scored.sort((a, b) => a.ratio - b.ratio);
  return scored.slice(0, 3).map((s) => s.key);
}

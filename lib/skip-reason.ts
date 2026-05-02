/** Best-effort classification from skip notes / verification context. */
export type SkipReasonKind = "invalid" | "no_email" | "manual" | "unknown";

export function parseSkipReason(notes: string | null): SkipReasonKind {
  const n = (notes || "").toLowerCase();
  if (/\bmanual\b|skipped manually|user skipped/i.test(n)) return "manual";
  if (/\binvalid\b|undeliverable|bounce/i.test(n)) return "invalid";
  if (/no email|no_email|missing email|no path/i.test(n)) return "no_email";
  return "unknown";
}

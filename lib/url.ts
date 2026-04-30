/** Full https URL suitable for linking; null if unusable after normalization. */
export function normalizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  if (!trimmed) return null;
  return `https://${trimmed}`;
}

/** Host/path for display: no protocol; leading www. trimmed. */
export function displayUrl(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
}

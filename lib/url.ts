/**
 * Full absolute http(s) URL suitable for linking. Bare hosts get https://.
 * Any other scheme (javascript:, data:, vbscript:, ftp:, …) returns null so a
 * poisoned DB value can never become a clickable script link on public pages.
 */
export function normalizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // Any other "scheme:" prefix (with or without //) is rejected.
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(trimmed)) return null;
  return "https://" + trimmed.replace(/^\/+/, "");
}

/**
 * Server-side input validation for URLs written to the DB: returns a cleaned
 * http(s) URL string (max 300 chars), or null when invalid.
 */
export function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = normalizeExternalUrl(raw);
  if (!normalized || normalized.length > 300 || /\s/.test(normalized)) return null;
  try {
    const u = new URL(normalized);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return normalized;
  } catch {
    return null;
  }
}

/** Friendly display: no protocol, no leading www., no trailing slash. */
export function displayUrl(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

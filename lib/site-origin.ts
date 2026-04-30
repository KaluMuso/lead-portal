/** Canonical public origin for absolute URLs (OG previews, canonical links). */
export function getPublicSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  const v = process.env.VERCEL_URL?.trim().replace(/^https?:\/\//, "");
  if (v) return `https://${v.replace(/\/+$/, "")}`;

  return "http://localhost:3000";
}

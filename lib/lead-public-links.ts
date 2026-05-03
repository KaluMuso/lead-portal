/** Server-safe helpers used on the public lead route. */

const DEFAULT_CALENDLY = "https://calendly.com/convergeo/discovery";
const DEFAULT_SALES_EMAIL = "info@vergeo.company";
const DEFAULT_WHATSAPP_DIAL = "260761359005";

export function getCalendlyUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CALENDLY_URL?.trim().replace(/\/?$/, "") || DEFAULT_CALENDLY
  );
}

export function getSalesEmail(): string {
  return (
    process.env.NEXT_PUBLIC_SALES_EMAIL?.trim() ||
    process.env.NEXT_PUBLIC_PROSPER_EMAIL?.trim() ||
    DEFAULT_SALES_EMAIL
  );
}

/** Back-compat alias for callers still using the old name. */
export function getProsperEmail(): string {
  return getSalesEmail();
}

/** Digits-only E.164 local part for WhatsApp + tel: deeplinks e.g. 260761359005 */
export function getConvergeoWhatsappDial(): string {
  const raw = process.env.NEXT_PUBLIC_CONVERGEO_WHATSAPP || "";
  const cleaned = raw.replace(/\D/g, "");
  return cleaned || DEFAULT_WHATSAPP_DIAL;
}

export function buildProsperReplyMailto(companyDisplayName: string): string {
  const email = getSalesEmail();
  const subject = encodeURIComponent(
    `Following up on Convergeo's outreach to ${companyDisplayName}`
  );
  const body = encodeURIComponent(
    `Hi Prosper,\n\nI'm following up about the Convergeo profile you shared for ${companyDisplayName}.\n\nBest,\n`
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

export function buildProsperWaUrl(
  companyDisplayName: string,
  portalUrl?: string | null
): string | null {
  const dial = getConvergeoWhatsappDial();
  if (!dial) return null;
  const portalBit = portalUrl ? ` and just saw the Convergeo lead profile at ${portalUrl}` : "";
  const text = encodeURIComponent(
    `Hi Prosper, I'm from ${companyDisplayName}${portalBit}. Want to chat about what you can do for us.`
  );
  return `https://wa.me/${dial}?text=${text}`;
}

export function buildProsperTelHref(): string {
  return `tel:+${getConvergeoWhatsappDial()}`;
}

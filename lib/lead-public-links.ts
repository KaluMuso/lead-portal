/** Server-safe helpers used on the public lead route. */

const DEFAULT_CALENDLY = "https://calendly.com/convergeo/discovery";
const DEFAULT_PROSPER = "prosper@vergeo.company";

export function getCalendlyUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CALENDLY_URL?.trim().replace(/\/?$/, "") || DEFAULT_CALENDLY
  );
}

export function getProsperEmail(): string {
  return (
    process.env.NEXT_PUBLIC_PROSPER_EMAIL?.trim() ||
    DEFAULT_PROSPER
  );
}

/** Digits-only E.164 local part for WhatsApp deeplinks e.g. 260XXXXXXXXX */
export function getConvergeoWhatsappDial(): string {
  const raw = process.env.NEXT_PUBLIC_CONVERGEO_WHATSAPP || "";
  return raw.replace(/\D/g, "") || "";
}

export function buildProsperReplyMailto(companyDisplayName: string): string {
  const email = getProsperEmail();
  const subject = encodeURIComponent(
    `Re: Convergeo profile — ${companyDisplayName}`
  );
  const body = encodeURIComponent(
    `Hi Prosper,\n\nI'm following up about the Convergeo profile you shared for ${companyDisplayName}.\n\nBest,\n`
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

export function buildProsperWaUrl(companyDisplayName: string): string | null {
  const dial = getConvergeoWhatsappDial();
  if (!dial) return null;
  const text = encodeURIComponent(
    `Hi Prosper — I saw the Convergeo profile you put together for ${companyDisplayName}. Let's talk next steps.`
  );
  return `https://wa.me/${dial}?text=${text}`;
}

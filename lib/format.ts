/**
 * Locale-pinned formatters. Important: passing `undefined` to `Intl` /
 * `toLocale*` methods makes Node use the server's locale (typically `en-US`)
 * while the browser uses the user's locale — which produces a hydration
 * mismatch between server-rendered HTML and client-rendered HTML.
 *
 * Always use these helpers for any value that ships through SSR.
 */

const SAFE_LOCALE = "en-GB" as const;

const longDateFormatter = new Intl.DateTimeFormat(SAFE_LOCALE, {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat(SAFE_LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const monthDayFormatter = new Intl.DateTimeFormat(SAFE_LOCALE, {
  month: "short",
  day: "numeric",
});

/** Format an ISO timestamp as a long, locale-stable date (e.g. "30 April 2026"). */
export function formatLongDate(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "—";
  return longDateFormatter.format(d);
}

/** Format an ISO timestamp as a short, locale-stable date (e.g. "30 Apr 2026"). */
export function formatShortDate(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "—";
  return shortDateFormatter.format(d);
}

/** Format as "30 Apr" — for compact chart x-axes. */
export function formatMonthDay(input: string | Date | null | undefined): string {
  if (!input) return "";
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "";
  return monthDayFormatter.format(d);
}

/** Pinned-locale integer formatting (e.g. "1,234"). Safe in SSR. */
export function formatInt(value: number): string {
  return new Intl.NumberFormat(SAFE_LOCALE).format(Math.round(value));
}

/** Pinned-locale fixed-decimal formatting (e.g. "12.34"). Safe in SSR. */
export function formatFixed(value: number, fractionDigits = 2): string {
  return new Intl.NumberFormat(SAFE_LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

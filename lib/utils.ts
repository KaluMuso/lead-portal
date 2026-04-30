import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind class lists conditionally without conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Format an ISO date as a friendly relative string (e.g. "3 days ago"). */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} mo ago`;
  const y = Math.floor(d / 365);
  return `${y} yr${y === 1 ? "" : "s"} ago`;
}

/** Best-effort title-case for sector slugs like `food_and_beverage`. */
export function humanize(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/[_-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Compact a long URL/email for display, keeping protocol + host. */
export function compactUrl(url: string | null | undefined, max = 36): string {
  if (!url) return "";
  const stripped = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return stripped.length > max ? `${stripped.slice(0, max - 1)}…` : stripped;
}

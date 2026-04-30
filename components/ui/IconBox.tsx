import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Small rounded container for an icon — used in cards / list items. */
export function IconBox({
  children,
  className,
  tone = "muted",
}: {
  children: ReactNode;
  className?: string;
  tone?: "muted" | "accent" | "info" | "success" | "warning" | "danger";
}) {
  const tones: Record<string, string> = {
    muted: "bg-elevated text-muted",
    accent: "bg-convergeo-orange/10 text-convergeo-orange",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    danger: "bg-red-500/10 text-red-600 dark:text-red-400",
  };
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

"use client";

import { type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border text-[11px] font-medium px-2.5 py-1 leading-none whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        neutral:
          "bg-elevated text-muted border-line",
        success:
          "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
        warning:
          "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
        danger:
          "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",
        info:
          "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30",
        accent:
          "bg-convergeo-orange/10 text-convergeo-700 dark:text-convergeo-300 border-convergeo-orange/30",
      },
      size: {
        sm: "text-[10px] px-2 py-0.5",
        md: "text-[11px] px-2.5 py-1",
      },
    },
    defaultVariants: { variant: "neutral", size: "md" },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({ className, variant, size, dot, children, ...rest }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...rest}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden />}
      {children}
    </span>
  );
}

/** Maps a `pipeline_status` value to badge styling. */
export function pipelineVariant(status?: string | null): BadgeProps["variant"] {
  switch (status) {
    case "sent":
    case "approved":
    case "replied":
      return "success";
    case "awaiting_approval":
      return "warning";
    case "skipped":
    case "invalid":
      return "danger";
    case "meeting_booked":
      return "accent";
    default:
      return "neutral";
  }
}

/** Maps an `email_verification_status` value to badge styling. */
export function verificationVariant(status?: string | null): BadgeProps["variant"] {
  switch (status) {
    case "valid":
      return "success";
    case "unknown_zm_review":
      return "info";
    case "risky_review":
      return "warning";
    case "invalid":
      return "danger";
    default:
      return "neutral";
  }
}

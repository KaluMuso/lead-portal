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
          "bg-convergeo-green/10 text-convergeo-green border-convergeo-green/30",
        warning:
          "bg-convergeo-orange/10 text-convergeo-orange border-convergeo-orange/30",
        danger:
          "bg-convergeo-red/10 text-convergeo-red border-convergeo-red/30",
        info:
          "bg-convergeo-blue/10 text-convergeo-blue border-convergeo-blue/30",
        accent:
          "bg-convergeo-magenta/10 text-convergeo-magenta border-convergeo-magenta/30",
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

/** Maps a `pipeline_status` value to badge styling — see `convergeo` palette. */
export function pipelineVariant(status?: string | null): BadgeProps["variant"] {
  switch (status) {
    case "sent":
    case "approved":
      return "success";
    case "replied":
      return "info";
    case "meeting_booked":
      return "accent";
    case "awaiting_approval":
    case "manual_pending":
      return "warning";
    case "unsubscribed":
      return "danger";
    case "skipped":
    case "invalid":
      return "neutral";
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

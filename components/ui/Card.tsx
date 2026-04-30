"use client";

import { forwardRef, type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const cardVariants = cva(
  "rounded-2xl border transition-colors duration-300",
  {
    variants: {
      variant: {
        default:
          "bg-surface border-line shadow-soft",
        elevated:
          "bg-surface border-line shadow-elevated",
        accent:
          "bg-surface border-line shadow-soft border-l-4 border-l-convergeo-orange",
        muted:
          "bg-elevated border-line",
        glass:
          "bg-surface/70 backdrop-blur border-line shadow-soft",
      },
      padding: {
        none: "",
        sm: "p-4",
        md: "p-6",
        lg: "p-8",
      },
      interactive: {
        true: "hover:shadow-elevated hover:-translate-y-0.5 transition-transform cursor-pointer",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      padding: "md",
      interactive: false,
    },
  }
);

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, padding, interactive, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ variant, padding, interactive }), className)}
      {...props}
    />
  )
);
Card.displayName = "Card";

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-start justify-between gap-4 mb-4", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("text-xs uppercase tracking-[0.14em] text-muted font-medium", className)} {...props} />
  );
}

export function CardEyebrow({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("text-[10px] uppercase tracking-[0.18em] text-subtle font-semibold", className)} {...props} />
  );
}

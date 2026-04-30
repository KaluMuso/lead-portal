"use client";

import { forwardRef, type ButtonHTMLAttributes, type AnchorHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { m, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap",
  {
    variants: {
      variant: {
        primary:
          "bg-convergeo-orange text-white hover:bg-convergeo-600 shadow-soft",
        secondary:
          "bg-surface text-ink border border-strong hover:bg-elevated",
        tertiary:
          "text-convergeo-orange hover:text-convergeo-600 underline-offset-4 hover:underline",
        ghost:
          "text-ink hover:bg-elevated",
        danger:
          "bg-red-600 text-white hover:bg-red-700 shadow-soft",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-5 text-base",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export { buttonVariants };

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...rest }, ref) => {
    const reduceMotion = useReducedMotion();
    const motionProps = reduceMotion
      ? {}
      : {
          whileHover: { scale: 1.02 },
          whileTap: { scale: 0.97 },
          transition: { type: "spring" as const, stiffness: 400, damping: 22 },
        };

    return (
      <m.button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        {...motionProps}
        {...(rest as React.ComponentProps<typeof m.button>)}
      >
        {loading && (
          <span
            aria-hidden
            className="inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"
          />
        )}
        {children}
      </m.button>
    );
  }
);
Button.displayName = "Button";

export interface ButtonLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof buttonVariants> {}

/** Anchor styled as a button — for navigation / external links. */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(
  ({ className, variant, size, children, ...rest }, ref) => {
    const reduceMotion = useReducedMotion();
    const motionProps = reduceMotion
      ? {}
      : {
          whileHover: { scale: 1.02 },
          whileTap: { scale: 0.97 },
          transition: { type: "spring" as const, stiffness: 400, damping: 22 },
        };

    return (
      <m.a
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...motionProps}
        {...(rest as React.ComponentProps<typeof m.a>)}
      >
        {children}
      </m.a>
    );
  }
);
ButtonLink.displayName = "ButtonLink";

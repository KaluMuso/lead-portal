import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
}

export function Logo({ className, size = 28, showWordmark = true }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display tracking-tight", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="7" fill="#cd5c34" />
        <path
          d="M9 11.5h14M9 16h10M9 20.5h7"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
          Convergeo
        </span>
      )}
    </span>
  );
}

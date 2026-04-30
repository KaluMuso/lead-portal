import { Logo } from "@/components/ui/Logo";
import { formatLongDate } from "@/lib/format";

export function LeadFooter({ lastEnrichedAt }: { lastEnrichedAt: string | null }) {
  // Locale-pinned: SSR (Node, en-US default) and client must agree on the exact
  // string to avoid React hydration error #418. See lib/format.ts.
  const refreshed = formatLongDate(lastEnrichedAt);

  return (
    <footer className="mt-16 pt-8 border-t border-line text-xs text-muted">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Logo size={24} />
          <span className="text-muted">
            Lusaka, Zambia · registered local business
          </span>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <a
            href="https://vergeo.company"
            target="_blank"
            rel="noreferrer"
            className="hover:text-convergeo-orange transition-colors"
          >
            vergeo.company
          </a>
          <a
            href="mailto:convergeozambia@gmail.com"
            className="hover:text-convergeo-orange transition-colors"
          >
            convergeozambia@gmail.com
          </a>
          <span>Data last refreshed: {refreshed}</span>
        </div>
      </div>
      <p className="mt-6 text-[11px] text-subtle leading-relaxed">
        This page is generated from publicly available information about your business. If anything
        here is inaccurate, reply to the email we sent or contact{" "}
        <a
          href="mailto:convergeozambia@gmail.com"
          className="text-convergeo-orange hover:underline"
        >
          convergeozambia@gmail.com
        </a>{" "}
        and we&apos;ll fix it or remove your record.
      </p>
    </footer>
  );
}

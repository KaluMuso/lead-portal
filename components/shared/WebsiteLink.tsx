import { ExternalLink } from "lucide-react";
import { normalizeExternalUrl, displayUrl } from "@/lib/url";

interface Props {
  website: string | null | undefined;
  className?: string;
}

export function WebsiteLink({ website, className }: Props) {
  const href = normalizeExternalUrl(website);
  if (!href) {
    return <span className="text-subtle italic">Not on file</span>;
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={
        "inline-flex items-center gap-1.5 text-convergeo-orange hover:text-convergeo-600 transition-colors " +
        (className || "")
      }
    >
      {displayUrl(website)}
      <ExternalLink className="h-3.5 w-3.5 opacity-70 shrink-0" aria-hidden />
    </a>
  );
}

import Link from "next/link";
import { Nav } from "@/components/ui/Nav";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <div className="text-xs uppercase tracking-[0.18em] text-convergeo-orange font-semibold">
            404 · Lead not found
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mt-3">
            That link doesn&apos;t match a record.
          </h1>
          <p className="text-muted mt-4 leading-relaxed">
            The URL you followed has expired or doesn&apos;t match anything in our system. If you
            received this URL from Convergeo, double-check it or reply to the original email.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <ButtonLink href="https://vergeo.company" variant="primary">
              Convergeo home →
            </ButtonLink>
            <Link
              href="/"
              className="inline-flex items-center h-10 px-4 text-sm font-medium text-muted hover:text-ink transition-colors"
            >
              Lead portal home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  MapPin,
  MessageCircle,
  Globe,
} from "lucide-react";
import { Nav } from "@/components/ui/Nav";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { IconBox } from "@/components/ui/IconBox";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-hero-light dark:bg-hero-dark border-b border-line">
          <div className="max-w-5xl mx-auto px-5 sm:px-6 py-20 sm:py-28 text-center">
            <div className="text-xs uppercase tracking-[0.2em] text-convergeo-orange font-semibold">
              Convergeo · Lead Intelligence Engine
            </div>
            <h1 className="mt-3 font-display text-4xl sm:text-6xl font-semibold leading-[1.05] tracking-tight">
              Built for Zambian businesses,{" "}
              <span className="text-convergeo-orange">delivered in 5 days.</span>
            </h1>
            <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg text-muted leading-relaxed">
              This is the private portal for prospects we&apos;ve researched. If we sent you a link,
              open it directly to see what we&apos;ve learned about your business and what we&apos;d
              build next.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink href="https://vergeo.company" target="_blank" rel="noreferrer" size="lg">
                Visit vergeo.company
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-convergeo-orange transition-colors"
              >
                Admin sign-in
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Value props */}
        <section className="max-w-5xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              {
                icon: <Sparkles className="h-5 w-5" />,
                title: "Insight, not noise",
                body: "Every lead profile is built from public data, scored on five signals, and explained in plain language.",
                tone: "accent" as const,
              },
              {
                icon: <ShieldCheck className="h-5 w-5" />,
                title: "Private by design",
                body: "Each profile sits behind a unique link. We never publish leads or send unsolicited bulk email.",
                tone: "info" as const,
              },
              {
                icon: <MapPin className="h-5 w-5" />,
                title: "Local first",
                body: "Lusaka-based team. We optimise for Zambian payments, WhatsApp behaviour, and search visibility.",
                tone: "success" as const,
              },
            ].map((card) => (
              <Card key={card.title} padding="lg">
                <IconBox tone={card.tone}>{card.icon}</IconBox>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">{card.title}</h2>
                <p className="mt-2 text-sm text-muted leading-relaxed">{card.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* What we ship */}
        <section className="border-t border-line bg-elevated/40">
          <div className="max-w-5xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-1">
                <div className="text-xs uppercase tracking-[0.2em] text-convergeo-orange font-semibold">
                  What we ship
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">
                  Practical software for the day-to-day work.
                </h2>
                <p className="mt-3 text-sm text-muted leading-relaxed">
                  We&apos;re a small team. We focus on the things that move revenue for Zambian
                  businesses — and ignore everything else.
                </p>
              </div>
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: <MessageCircle className="h-4 w-4" />,
                    title: "Vergeo Instant-Connect",
                    body: "Turn your WhatsApp number into an inbox, autoresponder, and order tracker.",
                  },
                  {
                    icon: <Globe className="h-4 w-4" />,
                    title: "Web + mobile builds",
                    body: "Fast, modern websites and apps that look like the brand you want to be.",
                  },
                  {
                    icon: <Sparkles className="h-4 w-4" />,
                    title: "Reporting that runs itself",
                    body: "Sales, ops and finance summaries delivered to your phone every Monday morning.",
                  },
                  {
                    icon: <ShieldCheck className="h-4 w-4" />,
                    title: "Lead Intelligence",
                    body: "Cold-research pipeline that finds the next 100 businesses worth talking to.",
                  },
                ].map((item) => (
                  <Card key={item.title} variant="muted" padding="md">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <span className="text-convergeo-orange">{item.icon}</span>
                      {item.title}
                    </div>
                    <p className="mt-1.5 text-xs text-muted leading-relaxed">{item.body}</p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Footer CTA */}
        <section className="border-t border-line">
          <div className="max-w-5xl mx-auto px-5 sm:px-6 py-12 text-sm text-muted flex flex-wrap items-center justify-between gap-4">
            <div>
              30+ Zambian businesses already on Convergeo. Lusaka-based, registered locally.
            </div>
            <div className="flex gap-4">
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
              <Link href="/admin" className="hover:text-convergeo-orange transition-colors">
                Admin
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

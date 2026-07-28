import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/marketing/reveal";
import { EquityBackdrop } from "@/components/marketing/product-visuals";

/**
 * Shared building blocks for the marketing feature pages (/calendar,
 * /ai-analyst, /bulk-entry, /analytics). Keeps the pages consistent with the
 * home page's language: emerald-ink hero band, alternating detail rows, a
 * closing CTA. All Server Components.
 */

/** Dark emerald-ink page hero, matching the home hero and CTA bands. */
export function PageHero({
  eyebrow,
  title,
  blurb,
  visual,
}: {
  eyebrow: string;
  title: React.ReactNode;
  blurb: string;
  visual: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[oklch(0.17_0.028_162)] text-[oklch(0.96_0.01_160)]">
      <EquityBackdrop className="text-emerald-400/60 [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[55rem] -translate-x-1/2 rounded-full bg-emerald-400/12 blur-3xl"
      />
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 pb-16 pt-16 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-12 lg:pb-24 lg:pt-24">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {eyebrow}
          </span>
          <h1 className="mt-5 text-balance text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-tight">
            {title}
          </h1>
          <p className="mt-5 max-w-md text-pretty leading-relaxed text-[oklch(0.82_0.02_160)] sm:text-lg">
            {blurb}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-11 bg-emerald-500 px-6 text-base text-white hover:bg-emerald-400"
            >
              <Link href="/signup">
                Start free
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-white/15 bg-white/5 px-6 text-base text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/">Back to overview</Link>
            </Button>
          </div>
        </div>

        <div className="dark relative">
          <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-emerald-400/10 blur-2xl" />
          <div className="relative rounded-3xl border border-white/10 bg-[oklch(0.2_0.01_160)] p-3 shadow-2xl shadow-black/40 sm:p-4">
            {visual}
          </div>
        </div>
      </div>
    </section>
  );
}

/** An alternating text/visual detail row, like the home feature sections. */
export function DetailRow({
  title,
  body,
  points,
  visual,
  flip = false,
}: {
  title: string;
  body: string;
  points: string[];
  visual: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <Reveal
      as="section"
      className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-20"
    >
      <div className={cn(flip && "lg:order-2")}>
        <h2 className="text-balance text-[clamp(1.5rem,3vw,2.125rem)] font-semibold leading-tight tracking-tight">
          {title}
        </h2>
        <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
          {body}
        </p>
        <ul className="mt-6 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <Check className="size-3" aria-hidden />
              </span>
              <span className="leading-relaxed">{point}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={cn("relative", flip && "lg:order-1")}>
        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-emerald-500/5 blur-2xl" />
        {visual}
      </div>
    </Reveal>
  );
}

/** A three-up band of small facts, used to enumerate concrete capabilities. */
export function FactGrid({
  eyebrow,
  title,
  facts,
}: {
  eyebrow: string;
  title: string;
  facts: { title: string; body: string }[];
}) {
  return (
    <section className="border-t bg-muted/20">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
        <Reveal className="max-w-2xl">
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            {eyebrow}
          </span>
          <h2 className="mt-3 text-balance text-[clamp(1.5rem,3vw,2.125rem)] font-semibold tracking-tight">
            {title}
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact, i) => (
            <Reveal key={fact.title} delay={i * 70}>
              <h3 className="text-base font-semibold tracking-tight">
                {fact.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {fact.body}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Closing emerald CTA band, shared across feature pages. */
export function PageCta({
  title,
  blurb,
}: {
  title: string;
  blurb: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[oklch(0.17_0.028_162)] text-[oklch(0.96_0.01_160)]">
      <EquityBackdrop className="text-emerald-400/50 [mask-image:radial-gradient(120%_120%_at_50%_100%,black,transparent_75%)]" />
      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-5 py-20 text-center sm:px-8 lg:py-24">
        <h2 className="text-balance text-[clamp(1.75rem,4vw,2.75rem)] font-semibold leading-[1.1] tracking-tight">
          {title}
        </h2>
        <p className="mt-4 max-w-lg text-pretty text-[oklch(0.82_0.02_160)]">
          {blurb}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="h-11 bg-emerald-500 px-7 text-base text-white hover:bg-emerald-400"
          >
            <Link href="/signup">
              Create your free account
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-11 border-white/15 bg-white/5 px-7 text-base text-white hover:bg-white/10 hover:text-white"
          >
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
        <p className="mt-8 max-w-md text-xs text-[oklch(0.66_0.02_160)]">
          PnL Trak provides historical analysis of your own journal. It is not
          financial advice.
        </p>
      </div>
    </section>
  );
}

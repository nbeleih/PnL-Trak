import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CalendarMock,
  EquityBackdrop,
  HeroStatRow,
} from "@/components/marketing/product-visuals";

/**
 * The hero commits to a dark emerald-ink canvas that stays constant across
 * light/dark as a brand moment, matching the auth panel
 * (src/app/(auth)/layout.tsx). The `dark` class scopes the theme tokens used
 * by the product frame so the mini dashboard renders in its dark treatment on
 * this always-dark surface.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-[oklch(0.17_0.028_162)] text-[oklch(0.96_0.01_160)]">
      <EquityBackdrop className="text-emerald-400/70 [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_78%,transparent)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-emerald-400/12 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:pb-28 lg:pt-24">
        {/* Copy */}
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200 duration-700 ease-out animate-in fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Trading journal, with an AI analyst
          </span>

          <h1 className="mt-5 text-balance text-[clamp(2.5rem,6vw,4.25rem)] font-semibold leading-[1.02] tracking-tight duration-700 ease-out animate-in fade-in slide-in-from-bottom-3 motion-reduce:animate-none">
            Know your edge.
            <br />
            <span className="text-emerald-400">Trade the plan.</span>
          </h1>

          <p className="mt-6 max-w-md text-pretty text-base leading-relaxed text-[oklch(0.82_0.02_160)] delay-100 duration-700 ease-out animate-in fade-in slide-in-from-bottom-3 fill-mode-both motion-reduce:animate-none sm:text-lg">
            Log every trade in seconds, see your P&amp;L on a calendar and
            dashboard, then ask an AI that actually knows your setups, rules,
            and results.
          </p>

          <div className="mt-8 flex flex-col gap-3 delay-200 duration-700 ease-out animate-in fade-in slide-in-from-bottom-3 fill-mode-both motion-reduce:animate-none sm:flex-row">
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
              <a href="#how">See how it works</a>
            </Button>
          </div>

          <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[oklch(0.74_0.02_160)] delay-300 duration-700 ease-out animate-in fade-in fill-mode-both motion-reduce:animate-none">
            {["Free to start", "No card required", "Private by default"].map(
              (item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-emerald-400" aria-hidden />
                  {item}
                </li>
              )
            )}
          </ul>
        </div>

        {/* Product frame — scoped to dark theme tokens */}
        <div className="dark relative delay-200 duration-1000 ease-out animate-in fade-in slide-in-from-bottom-6 fill-mode-both motion-reduce:animate-none">
          <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-emerald-400/10 blur-2xl" />
          <div className="relative space-y-3 rounded-3xl border border-white/10 bg-[oklch(0.2_0.01_160)] p-3 shadow-2xl shadow-black/40 sm:p-4">
            <div className="flex items-center gap-1.5 px-1 pt-0.5">
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="ml-2 font-mono text-[10px] text-white/35">
                pnltrak.app/dashboard
              </span>
            </div>
            <HeroStatRow />
            <CalendarMock compact />
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EquityBackdrop } from "@/components/marketing/product-visuals";

export function FinalCta() {
  return (
    <section className="relative isolate overflow-hidden bg-[oklch(0.17_0.028_162)] text-[oklch(0.96_0.01_160)]">
      <EquityBackdrop className="text-emerald-400/60 [mask-image:radial-gradient(120%_120%_at_50%_100%,black,transparent_75%)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/2 h-72 w-[50rem] -translate-x-1/2 rounded-full bg-emerald-400/12 blur-3xl"
      />
      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-5 py-24 text-center sm:px-8 lg:py-32">
        <h2 className="text-balance text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-[1.05] tracking-tight">
          Start the journal that
          <br className="hidden sm:block" /> knows your trading
        </h2>
        <p className="mt-5 max-w-lg text-pretty text-[oklch(0.82_0.02_160)] sm:text-lg">
          Free to start, no card required. Log your first trade in under a
          minute and let the numbers tell you the truth.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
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
        <p className="mt-10 max-w-md text-xs text-[oklch(0.66_0.02_160)]">
          PnL Trak provides historical analysis of your own journal. It is not
          financial advice.
        </p>
      </div>
    </section>
  );
}

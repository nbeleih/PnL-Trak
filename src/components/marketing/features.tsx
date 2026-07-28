import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  KeyRound,
  ListChecks,
  Sparkles,
  Wand2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Reveal } from "@/components/marketing/reveal";
import {
  AiChatMock,
  CalendarMock,
  DashboardStatRow,
  ImportMock,
} from "@/components/marketing/product-visuals";

/* ---------------------------------------------------------------- Trust bar */

const TRUST = [
  { label: "Your data, private by default", detail: "Row-level isolation" },
  { label: "Bring your own AI key", detail: "OpenAI or Anthropic" },
  { label: "Deterministic stats", detail: "Numbers never disagree" },
  { label: "Desktop and mobile", detail: "Log from anywhere" },
];

export function TrustBar() {
  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px overflow-hidden px-5 py-1 sm:px-8 lg:grid-cols-4">
        {TRUST.map((item) => (
          <div key={item.label} className="px-2 py-5 sm:px-4">
            <p className="text-sm font-medium leading-snug">{item.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Feature row */

type Feature = {
  id: string;
  href: string;
  eyebrow: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  points: string[];
  visual: React.ReactNode;
  /** When true, the visual sits on the left on desktop. */
  flip?: boolean;
};

function FeatureRow({ feature }: { feature: Feature }) {
  const Icon = feature.icon;
  return (
    <Reveal
      as="section"
      className="mx-auto grid w-full max-w-6xl scroll-mt-24 items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-24"
    >
      <div id={feature.id} className={cn(feature.flip && "lg:order-2")}>
        <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <Icon className="size-4" aria-hidden />
          {feature.eyebrow}
        </span>
        <h2 className="mt-3 text-balance text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold leading-tight tracking-tight">
          {feature.title}
        </h2>
        <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
          {feature.body}
        </p>
        <ul className="mt-6 space-y-3">
          {feature.points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <Check className="size-3" aria-hidden />
              </span>
              <span className="leading-relaxed">{point}</span>
            </li>
          ))}
        </ul>
        <Link
          href={feature.href}
          className="mt-7 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          Explore {feature.eyebrow}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className={cn("relative", feature.flip && "lg:order-1")}>
        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-emerald-500/5 blur-2xl" />
        {feature.visual}
      </div>
    </Reveal>
  );
}

const FEATURES: Feature[] = [
  {
    id: "calendar",
    href: "/calendar",
    eyebrow: "P&L Calendar",
    icon: CalendarDays,
    title: "Your whole track record, at a glance",
    body: "Green days, red days, and the totals in between. Switch between week, month, and year to see the shape of your trading instead of a spreadsheet full of rows.",
    points: [
      "Week, month, and year views, each with period totals",
      "Day heatmaps color every session by profit or loss",
      "Tap any day to see the trades and notes behind the number",
    ],
    visual: <CalendarMock />,
  },
  {
    id: "ai",
    href: "/ai-analyst",
    eyebrow: "AI Analyst",
    icon: Sparkles,
    title: "Ask your journal what is working",
    body: "An analyst that reads your own trades, setups, and rules, then answers in plain language and links back to the exact trades it used. Every stat is computed, not guessed.",
    points: [
      "Grounded answers cite the real trades behind them",
      "Bring your own OpenAI or Anthropic key, or use ours",
      "Teach it your setups and acronyms in a knowledge base",
    ],
    visual: <AiChatMock />,
    flip: true,
  },
  {
    id: "entry",
    href: "/bulk-entry",
    eyebrow: "Bulk entry",
    icon: Wand2,
    title: "Log trades the way you talk",
    body: "Describe a session in plain English and PnL Trak turns it into structured trades. You review everything before a single row is saved, so the record stays yours.",
    points: [
      "Type or paste a session; the AI extracts each trade",
      "Review, edit, and confirm before anything is written",
      "Or enter trades by hand with full control when you prefer",
    ],
    visual: <ImportMock />,
  },
  {
    id: "analytics",
    href: "/analytics",
    eyebrow: "Analytics dashboard",
    icon: ListChecks,
    title: "The metrics that actually move your P&L",
    body: "Win rate is only the start. PnL Trak tracks profit factor, expectancy, R-multiples, streaks, and how often you followed your own rules, so you can find the leak fast.",
    points: [
      "Net P&L, win rate, profit factor, and expectancy by period",
      "R-multiples and rule adherence when you log the risk",
      "Honest small-sample warnings, no vanity numbers",
    ],
    visual: <DashboardStatRow />,
    flip: true,
  },
];

export function FeatureSections() {
  return (
    <div id="features" className="divide-y divide-border/60">
      {FEATURES.map((feature) => (
        <FeatureRow key={feature.id} feature={feature} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- How it works */

const STEPS = [
  {
    n: "01",
    icon: Wand2,
    title: "Log a trade",
    body: "By hand in seconds, or by describing your session in plain English and letting the AI structure it.",
  },
  {
    n: "02",
    icon: CalendarDays,
    title: "See it land",
    body: "Every trade flows onto your calendar and dashboard, colored green or red, totaled by day, week, month, and year.",
  },
  {
    n: "03",
    icon: KeyRound,
    title: "Ask what is working",
    body: "Query your own journal and get grounded answers with the exact trades behind them, so you can trade the plan.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 border-t bg-muted/20">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <Reveal className="max-w-2xl">
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            How it works
          </span>
          <h2 className="mt-3 text-balance text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold tracking-tight">
            From a messy trading day to a clear edge in three steps
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-8 sm:grid-cols-3 sm:gap-6">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.n} delay={i * 90} className="relative">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {step.n}
                  </span>
                  <span className="h-px flex-1 bg-border" />
                  <Icon
                    className="size-5 text-muted-foreground"
                    aria-hidden
                  />
                </div>
                <h3 className="mt-4 text-lg font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

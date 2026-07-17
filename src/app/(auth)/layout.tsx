import Link from "next/link";
import { Sparkles, Wand2, ShieldCheck } from "lucide-react";

const POINTS = [
  { icon: Wand2, label: "Natural-language trade entry" },
  { icon: Sparkles, label: "An AI analyst grounded in your own data" },
  { icon: ShieldCheck, label: "Private by default" },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[0.9fr_1.1fr]">
      {/* Brand panel — desktop only. A committed dark emerald-ink surface
          that stays constant across light/dark as a brand moment. */}
      <aside className="relative hidden overflow-hidden bg-[oklch(0.17_0.028_162)] p-12 text-[oklch(0.96_0.01_160)] lg:flex lg:flex-col lg:justify-between">
        <svg
          viewBox="0 0 480 360"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 w-full"
          aria-hidden
        >
          <defs>
            <linearGradient id="equity" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                className="text-emerald-400"
                stopColor="currentColor"
                stopOpacity="0.22"
              />
              <stop
                offset="100%"
                stopColor="currentColor"
                stopOpacity="0"
                className="text-emerald-400"
              />
            </linearGradient>
          </defs>
          {[110, 180, 250, 320].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="480"
              y2={y}
              className="stroke-white/[0.04]"
              strokeWidth="1"
            />
          ))}
          <path
            d="M0,300 L48,292 L96,306 L144,258 L192,270 L240,214 L288,228 L336,168 L384,150 L432,96 L480,64 L480,360 L0,360 Z"
            fill="url(#equity)"
          />
          <path
            d="M0,300 L48,292 L96,306 L144,258 L192,270 L240,214 L288,228 L336,168 L384,150 L432,96 L480,64"
            fill="none"
            className="stroke-emerald-400"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <Link
          href="/"
          className="relative z-10 flex items-center gap-2 text-lg font-semibold tracking-tight"
        >
          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-400 text-[oklch(0.17_0.028_162)]">
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path
                d="M4 16l5-5 4 3 7-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          PnL Trak
        </Link>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Know your edge.
          </h2>
          <p className="text-[oklch(0.78_0.02_160)]">
            Log trades in seconds, then ask an AI that understands your setups,
            rules, and results.
          </p>
          <ul className="space-y-3">
            {POINTS.map((point) => {
              const Icon = point.icon;
              return (
                <li
                  key={point.label}
                  className="flex items-center gap-3 text-sm text-[oklch(0.88_0.015_160)]"
                >
                  <span className="flex size-7 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {point.label}
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-[oklch(0.68_0.02_160)]">
          Historical analysis of your own journal. Not financial advice.
        </p>
      </aside>

      {/* Form column */}
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <div className="mb-10 lg:hidden">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                <path
                  d="M4 16l5-5 4 3 7-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            PnL Trak
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-3 duration-500 ease-out motion-reduce:animate-none">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

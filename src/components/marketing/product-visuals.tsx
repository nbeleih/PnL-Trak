/**
 * Authentic in-code product visuals for the marketing landing page.
 *
 * These are Server Components with no client JS. Every figure is deterministic
 * sample data (never Math.random / Date.now), and the colours mirror the real
 * app: green/red P&L tone from src/lib/format.ts and the calendar's
 * bg-emerald-500/10 / bg-red-500/10 day-cell conventions
 * (src/app/app/dashboard/page.tsx). The numbers are illustrative sample data,
 * not real results.
 */
import { ArrowUpRight, BookOpenText, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

/** Faint emerald equity-curve + grid, reused from the auth brand panel. */
export function EquityBackdrop({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 360"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="mkt-equity" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[70, 130, 190, 250, 310].map((y) => (
        <line
          key={y}
          x1="0"
          y1={y}
          x2="480"
          y2={y}
          stroke="currentColor"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      ))}
      <path
        d="M0,300 L48,292 L96,306 L144,258 L192,270 L240,214 L288,228 L336,168 L384,150 L432,96 L480,64 L480,360 L0,360 Z"
        fill="url(#mkt-equity)"
      />
      <path
        d="M0,300 L48,292 L96,306 L144,258 L192,270 L240,214 L288,228 L336,168 L384,150 L432,96 L480,64"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------------------------------------------------------------- Dashboard */

type Stat = { label: string; value: string; hint: string; tone?: "up" | "down" };

const HERO_STATS: Stat[] = [
  { label: "Net P&L", value: "+$4,820", hint: "MTD", tone: "up" },
  { label: "Win rate", value: "58%", hint: "24W · 17L" },
  { label: "Profit factor", value: "2.14", hint: "Gross 1.9k / 0.9k" },
];

const FULL_STATS: Stat[] = [
  { label: "Net P&L", value: "+$4,820", hint: "41 closed trades", tone: "up" },
  { label: "Win rate", value: "58%", hint: "24W · 17L · 3BE" },
  { label: "Profit factor", value: "2.14", hint: "Gross 1.9k / 0.9k" },
  { label: "Expectancy", value: "+$117", hint: "Per closed trade", tone: "up" },
  { label: "Avg R", value: "1.4R", hint: "31 with risk data" },
  { label: "Rule adherence", value: "82%", hint: "38 trades tracked" },
];

function toneClass(tone?: "up" | "down") {
  if (tone === "up") return "text-emerald-600 dark:text-emerald-400";
  if (tone === "down") return "text-red-600 dark:text-red-400";
  return "text-foreground";
}

function StatTile({ stat }: { stat: Stat }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="text-[11px] text-muted-foreground">{stat.label}</p>
      <p
        className={cn(
          "mt-1 font-mono text-base font-semibold tabular-nums sm:text-lg",
          toneClass(stat.tone)
        )}
      >
        {stat.value}
      </p>
      <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
        {stat.hint}
      </p>
    </div>
  );
}

/** Compact stat row used inside the hero product frame. */
export function HeroStatRow() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {HERO_STATS.map((stat) => (
        <StatTile key={stat.label} stat={stat} />
      ))}
    </div>
  );
}

/** Full six-tile dashboard grid for the analytics feature section. */
export function DashboardStatRow() {
  return (
    <div className="rounded-2xl border bg-card/60 p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium">Performance</p>
        <div className="flex gap-1 rounded-lg bg-muted p-0.5 text-[11px]">
          {["7D", "30D", "MTD", "All"].map((period, i) => (
            <span
              key={period}
              className={cn(
                "rounded-md px-2 py-0.5 font-medium",
                i === 1
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              )}
            >
              {period}
            </span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FULL_STATS.map((stat) => (
          <StatTile key={stat.label} stat={stat} />
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Calendar */

// A four-week month sample. Each cell: net P&L in whole dollars (0 = no trade).
// Mirrors computeDailySummaries → the calendar colours days by sign.
const CAL_WEEKS: number[][] = [
  [0, 120, -60, 240, 90, 0, 0],
  [0, -140, 180, 75, 320, 0, 0],
  [0, 210, 60, -95, 150, 0, 0],
  [0, 0, 130, 280, -40, 0, 0],
];

const DOW = ["M", "T", "W", "T", "F", "S", "S"];

function dayCellClass(pnl: number) {
  if (pnl > 0) return "bg-emerald-500/10 border-emerald-500/20";
  if (pnl < 0) return "bg-red-500/10 border-red-500/20";
  return "bg-transparent";
}

function dayToneClass(pnl: number) {
  if (pnl > 0) return "text-emerald-600 dark:text-emerald-400";
  if (pnl < 0) return "text-red-600 dark:text-red-400";
  return "text-muted-foreground";
}

function fmtShort(pnl: number) {
  const abs = Math.abs(pnl);
  const sign = pnl > 0 ? "+" : "-";
  return `${sign}$${abs}`;
}

/** Month calendar heatmap, sized for hero (compact) or feature (full). */
export function CalendarMock({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border bg-card/60 p-3 shadow-sm sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium">March 2026</p>
        <p className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          +$1,860 · 21 trades
        </p>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {DOW.map((d, i) => (
          <span
            key={i}
            className="pb-0.5 text-center text-[10px] font-medium text-muted-foreground"
          >
            {d}
          </span>
        ))}
        {CAL_WEEKS.flat().map((pnl, i) => {
          const weekend = i % 7 >= 5;
          return (
            <div
              key={i}
              className={cn(
                "flex flex-col justify-between rounded-md border p-1",
                compact ? "min-h-9" : "min-h-12 sm:min-h-14",
                weekend ? "opacity-40" : "",
                dayCellClass(pnl)
              )}
            >
              <span className="text-[9px] leading-none text-muted-foreground">
                {i + 1}
              </span>
              {pnl !== 0 ? (
                <span
                  className={cn(
                    "font-mono text-[10px] font-semibold leading-none tabular-nums sm:text-xs",
                    dayToneClass(pnl)
                  )}
                >
                  {fmtShort(pnl)}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ AI chat */

export function AiChatMock() {
  return (
    <div className="rounded-2xl border bg-card/60 p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <Sparkles className="size-3.5" aria-hidden />
        </span>
        <p className="text-sm font-medium">AI Analyst</p>
        <span className="ml-auto font-mono text-[10px] text-muted-foreground">
          grounded in your journal
        </span>
      </div>

      <div className="space-y-3 text-sm">
        <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">
          What&apos;s my most profitable setup this month?
        </div>

        <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-sm border bg-background px-3 py-2.5">
          <p className="text-foreground/90">
            Your{" "}
            <span className="font-medium text-foreground">
              opening-range breakout
            </span>{" "}
            is carrying the month: 11 trades,{" "}
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              +$2,940
            </span>{" "}
            net at a 64% win rate and 1.8R average.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["ES · Mar 6 · +$420", "NQ · Mar 12 · +$610", "ES · Mar 19 · +$285"].map(
              (t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-md border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                >
                  {t}
                  <ArrowUpRight className="size-2.5" aria-hidden />
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- Natural-language import */

export function ImportMock() {
  const chips = [
    { sym: "ES", dir: "Long", pnl: "+$420", up: true },
    { sym: "NQ", dir: "Short", pnl: "-$180", up: false },
    { sym: "CL", dir: "Long", pnl: "+$260", up: true },
  ];
  return (
    <div className="rounded-2xl border bg-card/60 p-4 shadow-sm">
      <p className="mb-2 text-sm font-medium">Bulk entry</p>
      <div className="rounded-xl border bg-background p-3 text-sm text-foreground/90">
        &ldquo;Long ES +420 followed my plan, shorted NQ lost 180 chased it, CL
        long +260.&rdquo;
      </div>

      <div className="my-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        parsed into 3 trades
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="space-y-1.5">
        {chips.map((c) => (
          <div
            key={c.sym}
            className="flex items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5"
          >
            <span className="font-medium">{c.sym}</span>
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
              {c.dir}
            </span>
            <span
              className={cn(
                "ml-auto font-mono text-sm font-semibold tabular-nums",
                c.up
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              )}
            >
              {c.pnl}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Review every trade before anything is saved.
      </p>
    </div>
  );
}

/* --------------------------------------------------------- Week-view calendar */

// One trading week. Each entry: label + net P&L + trade count.
const WEEK_DAYS = [
  { day: "Mon", date: "03/02", pnl: 120, trades: 3 },
  { day: "Tue", date: "03/03", pnl: -60, trades: 2 },
  { day: "Wed", date: "03/04", pnl: 240, trades: 4 },
  { day: "Thu", date: "03/05", pnl: 90, trades: 1 },
  { day: "Fri", date: "03/06", pnl: -35, trades: 2 },
];

export function WeekViewMock() {
  return (
    <div className="rounded-2xl border bg-card/60 p-3 shadow-sm sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium">Mar 2 – Mar 8</p>
        <p className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          +$355 · 12 trades
        </p>
      </div>
      <ul className="divide-y rounded-xl border">
        {WEEK_DAYS.map((d) => (
          <li
            key={d.day}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5",
              d.pnl > 0
                ? "bg-emerald-500/6"
                : d.pnl < 0
                  ? "bg-red-500/6"
                  : ""
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{d.day}</p>
              <p className="text-[11px] text-muted-foreground">
                {d.date} · {d.trades} trade{d.trades === 1 ? "" : "s"}
              </p>
            </div>
            <span
              className={cn(
                "font-mono text-sm font-semibold tabular-nums",
                dayToneClass(d.pnl)
              )}
            >
              {fmtShort(d.pnl)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------- Year heatmap */

// 12 months, each a deterministic net P&L. Drives a per-month card colour.
const YEAR = [
  { m: "Jan", pnl: 1240 },
  { m: "Feb", pnl: -320 },
  { m: "Mar", pnl: 1860 },
  { m: "Apr", pnl: 640 },
  { m: "May", pnl: -180 },
  { m: "Jun", pnl: 2110 },
  { m: "Jul", pnl: 380 },
  { m: "Aug", pnl: 920 },
  { m: "Sep", pnl: -540 },
  { m: "Oct", pnl: 1470 },
  { m: "Nov", pnl: 260 },
  { m: "Dec", pnl: 1680 },
];

function fmtK(pnl: number) {
  const sign = pnl > 0 ? "+" : "-";
  const abs = Math.abs(pnl);
  return abs >= 1000
    ? `${sign}$${(abs / 1000).toFixed(1)}k`
    : `${sign}$${abs}`;
}

export function YearHeatmapMock() {
  return (
    <div className="rounded-2xl border bg-card/60 p-3 shadow-sm sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium">2026</p>
        <p className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          +$11.5k · 214 trades
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {YEAR.map((month) => (
          <div
            key={month.m}
            className={cn(
              "flex flex-col gap-1 rounded-xl border p-2.5",
              month.pnl > 0
                ? "bg-emerald-500/10 border-emerald-500/20"
                : "bg-red-500/10 border-red-500/20"
            )}
          >
            <span className="text-[11px] font-medium text-muted-foreground">
              {month.m}
            </span>
            <span
              className={cn(
                "font-mono text-xs font-semibold tabular-nums sm:text-sm",
                dayToneClass(month.pnl)
              )}
            >
              {fmtK(month.pnl)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- AI conversations */

const CONVERSATIONS = [
  "What's my most profitable setup?",
  "Which day of the week do I lose on?",
  "How often do I break my own rules?",
  "Is my win rate better on ES or NQ?",
];

export function ConversationListMock() {
  return (
    <div className="rounded-2xl border bg-card/60 p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <Sparkles className="size-3.5" aria-hidden />
        </span>
        <p className="text-sm font-medium">Ask anything</p>
      </div>
      <ul className="space-y-1.5">
        {CONVERSATIONS.map((q) => (
          <li
            key={q}
            className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm text-foreground/90"
          >
            <span className="truncate">{q}</span>
            <ArrowUpRight
              className="ml-auto size-3.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------ Knowledge base */

const KNOWLEDGE = [
  { title: "Opening-range breakout", type: "Setup", body: "First 15m range; enter on break with volume. A+ only above the day's VWAP." },
  { title: "FVG", type: "Acronym", body: "Fair Value Gap. A 3-candle imbalance I use as a magnet for targets." },
  { title: "No trades after 2pm", type: "Rule", body: "Afternoon chop is my worst window. Flat by 2pm ET, no exceptions." },
];

export function KnowledgeMock() {
  return (
    <div className="rounded-2xl border bg-card/60 p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <BookOpenText className="size-3.5" aria-hidden />
        </span>
        <p className="text-sm font-medium">Knowledge base</p>
      </div>
      <ul className="divide-y rounded-xl border">
        {KNOWLEDGE.map((entry) => (
          <li key={entry.title} className="p-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{entry.title}</span>
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                {entry.type}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {entry.body}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  addYears,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { requireOnboarded } from "@/lib/auth/context";
import {
  listAccounts,
  listTradesForRange,
  resolveAccountId,
} from "@/lib/trades/queries";
import { computeDailySummaries } from "@/lib/analytics/metrics";
import { formatPnl, pnlToneClass } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { AccountFilter } from "@/components/account/account-filter";
import { WeekendToggle } from "@/components/calendar/weekend-toggle";

export const metadata = { title: "Calendar" };

type View = "week" | "month" | "year";
const VIEWS: { key: View; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

function weekStartIndex(pref: string): 0 | 1 | 6 {
  if (pref === "sunday") return 0;
  if (pref === "saturday") return 6;
  return 1;
}

function dayCellClasses(netPnl: number, tradeCount: number, open: boolean) {
  if (tradeCount === 0 || (open && netPnl === 0)) return "";
  if (netPnl > 0) return "bg-emerald-500/10";
  if (netPnl < 0) return "bg-red-500/10";
  return "bg-muted";
}

function heatCellClass(
  state: "profit" | "loss" | "breakeven" | "open" | "none",
  inMonth: boolean
) {
  if (!inMonth) return "bg-transparent";
  switch (state) {
    case "profit":
      return "bg-emerald-500";
    case "loss":
      return "bg-red-500";
    case "breakeven":
      return "bg-muted-foreground/50";
    case "open":
      return "bg-amber-400/70";
    default:
      return "bg-muted";
  }
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    anchor?: string;
    month?: string;
    account?: string;
  }>;
}) {
  const params = await searchParams;
  const ctx = await requireOnboarded();
  const tz = ctx.preferences.timezone;
  const locale = ctx.preferences.number_locale;
  const currency = ctx.preferences.default_currency;
  const showWeekends = ctx.preferences.show_weekends;
  const weekStartsOn = weekStartIndex(ctx.preferences.week_starts_on);

  const view: View = (["week", "month", "year"] as string[]).includes(
    params.view ?? ""
  )
    ? (params.view as View)
    : "month";

  const now = TZDate.tz(tz);
  const todayKey = format(now, "yyyy-MM-dd");
  // Old bookmarks may still use ?month=YYYY-MM.
  const anchorParam = params.anchor ?? params.month;

  // ---------- resolve the anchor per view ----------
  let anchorDate = now;
  if (anchorParam) {
    if (view === "month" && /^\d{4}-\d{2}$/.test(anchorParam)) {
      anchorDate = new TZDate(`${anchorParam}-01T00:00:00`, tz);
    } else if (view === "week" && /^\d{4}-\d{2}-\d{2}$/.test(anchorParam)) {
      anchorDate = new TZDate(`${anchorParam}T00:00:00`, tz);
    } else if (view === "year" && /^\d{4}$/.test(anchorParam)) {
      anchorDate = new TZDate(`${anchorParam}-01-01T00:00:00`, tz);
    }
  }

  // ---------- compute range + nav anchors ----------
  let rangeStart: Date;
  let rangeEnd: Date;
  let prevAnchor: string;
  let nextAnchor: string;
  let title: string;

  if (view === "week") {
    rangeStart = startOfWeek(anchorDate, { weekStartsOn });
    rangeEnd = endOfWeek(anchorDate, { weekStartsOn });
    prevAnchor = format(addDays(anchorDate, -7), "yyyy-MM-dd");
    nextAnchor = format(addDays(anchorDate, 7), "yyyy-MM-dd");
    title = `${format(rangeStart, "MMM d")} – ${format(rangeEnd, "MMM d, yyyy")}`;
  } else if (view === "year") {
    rangeStart = new TZDate(`${format(anchorDate, "yyyy")}-01-01T00:00:00`, tz);
    rangeEnd = new TZDate(`${format(anchorDate, "yyyy")}-12-31T00:00:00`, tz);
    prevAnchor = format(addYears(anchorDate, -1), "yyyy");
    nextAnchor = format(addYears(anchorDate, 1), "yyyy");
    title = format(anchorDate, "yyyy");
  } else {
    rangeStart = startOfWeek(startOfMonth(anchorDate), { weekStartsOn });
    rangeEnd = endOfWeek(endOfMonth(anchorDate), { weekStartsOn });
    prevAnchor = format(addMonths(anchorDate, -1), "yyyy-MM");
    nextAnchor = format(addMonths(anchorDate, 1), "yyyy-MM");
    title = format(anchorDate, "MMMM yyyy");
  }

  const accounts = await listAccounts();
  const accountId = resolveAccountId(params.account, accounts);
  // Every in-page link rebuilds its href from scratch, so the account has to
  // ride along explicitly or switching week/month/year would silently reset it.
  const accountQuery = accountId ? `&account=${accountId}` : "";

  const trades = await listTradesForRange(
    format(rangeStart, "yyyy-MM-dd"),
    format(rangeEnd, "yyyy-MM-dd"),
    accountId
  );
  const days = computeDailySummaries(trades);

  // ---------- period totals ----------
  const periodPrefix =
    view === "month"
      ? format(anchorDate, "yyyy-MM")
      : view === "year"
        ? format(anchorDate, "yyyy")
        : null;
  let periodPnl = 0;
  let periodTrades = 0;
  for (const [key, day] of days) {
    if (periodPrefix && !key.startsWith(periodPrefix)) continue;
    periodPnl += day.netPnl;
    periodTrades += day.tradeCount;
  }
  periodPnl = Math.round(periodPnl * 100) / 100;

  // ---------- day cells (week + month) ----------
  const cells: Date[] = [];
  if (view !== "year") {
    for (let d = rangeStart; d <= rangeEnd; d = addDays(d, 1)) {
      const dow = d.getDay();
      if (!showWeekends && (dow === 0 || dow === 6)) continue;
      cells.push(d);
    }
  }
  const columns = showWeekends ? 7 : 5;

  // ---------- months (year view) ----------
  // Each month card shows a mini heatmap: one small square per calendar
  // day, week-aligned, coloured by that day's result.
  type HeatCell = {
    inMonth: boolean;
    state: "profit" | "loss" | "breakeven" | "open" | "none";
  };
  const months =
    view === "year"
      ? Array.from({ length: 12 }, (_, i) => {
          const prefix = `${format(anchorDate, "yyyy")}-${String(i + 1).padStart(2, "0")}`;
          const monthStart = new TZDate(`${prefix}-01T00:00:00`, tz);
          const monthEnd = endOfMonth(monthStart);
          const gridStart = startOfWeek(monthStart, { weekStartsOn });
          const gridEnd = endOfWeek(monthEnd, { weekStartsOn });

          let netPnl = 0;
          let tradeCount = 0;
          const cells: HeatCell[] = [];
          for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) {
            const key = format(d, "yyyy-MM-dd");
            const inMonth = key.startsWith(prefix);
            const day = days.get(key);
            let state: HeatCell["state"] = "none";
            if (inMonth && day && day.tradeCount > 0) {
              netPnl += day.netPnl;
              tradeCount += day.tradeCount;
              if (day.hasOpenTrades && day.netPnl === 0) state = "open";
              else if (day.netPnl > 0) state = "profit";
              else if (day.netPnl < 0) state = "loss";
              else state = "breakeven";
            }
            cells.push({ inMonth, state });
          }

          return {
            prefix,
            label: format(monthStart, "MMM"),
            netPnl: Math.round(netPnl * 100) / 100,
            tradeCount,
            cells,
          };
        })
      : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className={`text-sm tabular-nums ${pnlToneClass(periodPnl)}`}>
            {periodTrades > 0
              ? `${formatPnl(periodPnl, currency, locale)} · ${periodTrades} trade${periodTrades === 1 ? "" : "s"}`
              : `No trades this ${view}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button asChild variant="outline" size="icon" className="size-9 lg:size-8">
            <Link
              href={`/app/calendar?view=${view}&anchor=${prevAnchor}${accountQuery}`}
              aria-label={`Previous ${view}`}
            >
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-9 lg:h-8">
            <Link href={`/app/calendar?view=${view}${accountQuery}`}>Today</Link>
          </Button>
          <Button asChild variant="outline" size="icon" className="size-9 lg:size-8">
            <Link
              href={`/app/calendar?view=${view}&anchor=${nextAnchor}${accountQuery}`}
              aria-label={`Next ${view}`}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1" role="tablist">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              role="tab"
              aria-selected={v.key === view}
              href={`/app/calendar?view=${v.key}${accountQuery}`}
              className={`rounded-md px-4 py-1.5 text-center text-sm font-medium transition-colors ${
                v.key === view
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <AccountFilter accounts={accounts} value={accountId ?? ""} />
          {view !== "year" ? <WeekendToggle show={showWeekends} /> : null}
        </div>
      </div>

      {view === "year" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {months.map((month) => (
            <Link
              key={month.prefix}
              href={`/app/calendar?view=month&anchor=${month.prefix}${accountQuery}`}
              aria-label={`${month.label}: ${
                month.tradeCount > 0
                  ? `${formatPnl(month.netPnl, currency, locale)}, ${month.tradeCount} trades`
                  : "no trades"
              }`}
              className="flex flex-col gap-3 rounded-2xl border bg-card p-3 transition-colors hover:bg-accent active:bg-accent"
            >
              <span className="text-center text-sm font-semibold">
                {month.label}
              </span>
              <div className="grid grid-cols-7 gap-[3px]" aria-hidden>
                {month.cells.map((cell, index) => (
                  <span
                    key={index}
                    className={`aspect-square rounded-[3px] ${heatCellClass(cell.state, cell.inMonth)}`}
                  />
                ))}
              </div>
              <span
                className={`mt-auto text-center text-sm font-semibold tabular-nums ${
                  month.tradeCount > 0
                    ? pnlToneClass(month.netPnl)
                    : "text-muted-foreground"
                }`}
              >
                {month.tradeCount > 0
                  ? formatPnl(month.netPnl, currency, locale)
                  : "—"}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div
          className={`grid gap-1 lg:gap-1.5 ${view === "week" ? "hidden lg:grid" : ""}`}
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {cells.slice(0, columns).map((d) => (
            <div
              key={`h-${format(d, "EEE")}`}
              className="pb-1 text-center text-xs font-medium text-muted-foreground"
            >
              {format(d, "EEE")}
            </div>
          ))}
          {cells.map((date) => {
            const key = format(date, "yyyy-MM-dd");
            const inPeriod =
              view === "week" ? true : isSameMonth(date, anchorDate);
            const day = days.get(key);
            const isToday = key === todayKey;
            const hasTrades = Boolean(day && day.tradeCount > 0);
            const openOnly = Boolean(day?.hasOpenTrades && day.netPnl === 0);

            let stateLabel = "No trades";
            let tone = "";
            if (day && hasTrades) {
              if (openOnly) {
                stateLabel = "Open";
                tone = "text-muted-foreground";
              } else if (day.netPnl > 0) {
                stateLabel = "Profit";
                tone = pnlToneClass(1);
              } else if (day.netPnl < 0) {
                stateLabel = "Loss";
                tone = pnlToneClass(-1);
              } else {
                stateLabel = "Breakeven";
                tone = "text-muted-foreground";
              }
            }

            return (
              <Link
                key={key}
                href={`/app/day/${key}`}
                aria-label={`${format(date, "MMMM d")}: ${stateLabel}${day ? `, ${day.tradeCount} trades` : ""}`}
                className={`flex flex-col rounded-lg border p-1.5 text-left transition-colors hover:bg-accent active:bg-accent ${
                  view === "week"
                    ? "min-h-28 lg:min-h-40 lg:p-3"
                    : "min-h-16 lg:min-h-24 lg:p-2"
                } ${inPeriod ? "" : "opacity-40"} ${isToday ? "border-primary" : ""} ${
                  day ? dayCellClasses(day.netPnl, day.tradeCount, openOnly) : ""
                }`}
              >
                <span className="text-xs font-medium">
                  {view === "week" ? format(date, "d MMM") : format(date, "d")}
                </span>
                {day && hasTrades ? (
                  <span className="mt-auto">
                    <span
                      className={`block truncate font-semibold tabular-nums ${
                        view === "week"
                          ? "text-sm lg:text-base"
                          : "text-[11px] lg:text-sm"
                      } ${tone}`}
                    >
                      {openOnly
                        ? "open"
                        : formatPnl(day.netPnl, currency, locale).replace(
                            /\.\d+$/,
                            ""
                          )}
                    </span>
                    <span
                      className={`block text-muted-foreground ${
                        view === "week" ? "text-xs" : "text-[10px]"
                      }`}
                    >
                      {view === "week"
                        ? `${day.tradeCount} trade${day.tradeCount === 1 ? "" : "s"}`
                        : `${day.tradeCount}t`}
                    </span>
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}

      {view === "week" ? (
        <ul className="divide-y rounded-xl border lg:hidden">
          {cells.map((date) => {
            const key = format(date, "yyyy-MM-dd");
            const day = days.get(key);
            const isToday = key === todayKey;
            const hasTrades = Boolean(day && day.tradeCount > 0);
            const openOnly = Boolean(day?.hasOpenTrades && day.netPnl === 0);
            return (
              <li key={key}>
                <Link
                  href={`/app/day/${key}`}
                  className={`flex items-center gap-3 p-4 transition-colors hover:bg-accent active:bg-accent ${
                    day ? dayCellClasses(day.netPnl, day.tradeCount, openOnly) : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {format(date, "EEEE")}
                      {isToday ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          Today
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(date, "MMM d")}
                      {hasTrades && day
                        ? ` · ${day.tradeCount} trade${day.tradeCount === 1 ? "" : "s"}`
                        : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${
                      hasTrades && day ? pnlToneClass(day.netPnl) : "text-muted-foreground"
                    }`}
                  >
                    {openOnly
                      ? "open"
                      : hasTrades && day
                        ? formatPnl(day.netPnl, currency, locale)
                        : "—"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

import Link from "next/link";
import { cookies } from "next/headers";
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
  UNASSIGNED_ACCOUNT,
  accountParam,
  countUnassignedTrades,
  listAccounts,
  listTradesForRange,
  resolveAccountScope,
} from "@/lib/trades/queries";
import {
  computeDailySummaries,
  computePerformance,
  filterToPeriod,
} from "@/lib/analytics/metrics";
import {
  formatDate,
  formatDateNoYear,
  formatPnl,
  formatPercent,
  pnlToneClass,
} from "@/lib/format";
import { withReturnPath } from "@/lib/nav/return-path";
import { cn } from "@/lib/utils";
import { AccountFilter } from "@/components/account/account-filter";
import {
  CollapsibleStats,
  STATS_COLLAPSED_COOKIE,
} from "@/components/dashboard/collapsible-stats";
import { LinkPendingMark } from "@/components/brand/link-pending-mark";
import { WeekendToggle } from "@/components/calendar/weekend-toggle";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Dashboard" };

type View = "week" | "month" | "year";
const VIEWS: { key: View; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

/**
 * Two presentations of the same period: a grid or a list. Deliberately not
 * called "Trades" — the sidebar already has a Trades section (the full,
 * filterable history), and reusing the word here implies they go to the
 * same place.
 */
type Tab = "calendar" | "list";
const TABS: { key: Tab; label: string }[] = [
  { key: "calendar", label: "Calendar" },
  { key: "list", label: "List" },
];

function weekStartIndex(pref: string): 0 | 1 | 6 {
  if (pref === "sunday") return 0;
  if (pref === "saturday") return 6;
  return 1;
}

/**
 * Builds a TZDate at local midnight in `tz` from a plain calendar string
 * ("2026", "2026-09", or "2026-09-15"), constructed from date *components* so
 * the result never depends on the server's own timezone.
 *
 * Passing the string straight to `new TZDate("2026-09-01T00:00:00", tz)` parses
 * it in the server's zone first — UTC on our Lambda host — so midnight on the
 * 1st lands at 8pm on the 31st in New York and every view renders a month
 * early. It only looked correct in local dev because the dev machine's zone
 * matches the user's. Components sidestep the parse entirely.
 */
function zonedDate(dateStr: string, tz: string): TZDate {
  const [year, month = 1, day = 1] = dateStr.split("-").map(Number);
  return new TZDate(year, month - 1, day, 0, 0, 0, tz);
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

function Stat({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: string;
  tone?: string;
  hint?: string;
}) {
  return (
    <Card className="py-4">
      <CardContent className="px-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`mt-1 text-lg font-semibold tabular-nums ${tone ?? ""}`}>
          {value}
        </p>
        {hint ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

const SEGMENT =
  "flex-1 rounded-md px-4 py-1.5 text-center text-sm font-medium transition-colors lg:flex-none";
const SEGMENT_ON = "bg-background shadow-sm";
const SEGMENT_OFF = "text-muted-foreground hover:text-foreground";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    anchor?: string;
    account?: string;
    tab?: string;
  }>;
}) {
  const params = await searchParams;
  const ctx = await requireOnboarded();
  const tz = ctx.preferences.timezone;
  const currency = ctx.preferences.default_currency;
  const locale = ctx.preferences.number_locale;
  const showWeekends = ctx.preferences.show_weekends;
  const weekStartsOn = weekStartIndex(ctx.preferences.week_starts_on);
  // Remembered per browser so a user who collapses the numbers stays collapsed
  // on their next visit (read here for a flash-free first paint).
  const statsCollapsed =
    (await cookies()).get(STATS_COLLAPSED_COOKIE)?.value === "1";

  const view: View = (["week", "month", "year"] as string[]).includes(
    params.view ?? ""
  )
    ? (params.view as View)
    : "month";
  const tab: Tab = params.tab === "list" ? "list" : "calendar";

  const now = TZDate.tz(tz);
  const todayKey = format(now, "yyyy-MM-dd");
  const anchorParam = params.anchor;

  // ---------- resolve the anchor per view ----------
  // `anchor` is only kept once it parses for the current view, so a stale or
  // hand-edited value falls back to today instead of riding along in every
  // link the page builds.
  let anchorDate = now;
  let anchor: string | undefined;
  if (anchorParam) {
    if (view === "month" && /^\d{4}-\d{2}$/.test(anchorParam)) {
      anchorDate = zonedDate(anchorParam, tz);
      anchor = anchorParam;
    } else if (view === "week" && /^\d{4}-\d{2}-\d{2}$/.test(anchorParam)) {
      anchorDate = zonedDate(anchorParam, tz);
      anchor = anchorParam;
    } else if (view === "year" && /^\d{4}$/.test(anchorParam)) {
      anchorDate = zonedDate(anchorParam, tz);
      anchor = anchorParam;
    }
  }

  // ---------- compute range + nav anchors ----------
  let rangeStart: Date;
  let rangeEnd: Date;
  let prevAnchor: string;
  let nextAnchor: string;
  let title: string;
  // Month and year grids are drawn in whole weeks, so the fetched range spills
  // into neighbouring periods. This prefix trims the stats back to the period
  // actually on screen; week view needs no trimming.
  let periodPrefix: string | null;

  if (view === "week") {
    rangeStart = startOfWeek(anchorDate, { weekStartsOn });
    rangeEnd = endOfWeek(anchorDate, { weekStartsOn });
    prevAnchor = format(addDays(anchorDate, -7), "yyyy-MM-dd");
    nextAnchor = format(addDays(anchorDate, 7), "yyyy-MM-dd");
    title = `${formatDateNoYear(rangeStart)} – ${formatDate(rangeEnd)}`;
    periodPrefix = null;
  } else if (view === "year") {
    rangeStart = zonedDate(format(anchorDate, "yyyy"), tz);
    rangeEnd = zonedDate(`${format(anchorDate, "yyyy")}-12-31`, tz);
    prevAnchor = format(addYears(anchorDate, -1), "yyyy");
    nextAnchor = format(addYears(anchorDate, 1), "yyyy");
    title = format(anchorDate, "yyyy");
    periodPrefix = format(anchorDate, "yyyy");
  } else {
    rangeStart = startOfWeek(startOfMonth(anchorDate), { weekStartsOn });
    rangeEnd = endOfWeek(endOfMonth(anchorDate), { weekStartsOn });
    prevAnchor = format(addMonths(anchorDate, -1), "yyyy-MM");
    nextAnchor = format(addMonths(anchorDate, 1), "yyyy-MM");
    title = format(anchorDate, "MMMM yyyy");
    periodPrefix = format(anchorDate, "yyyy-MM");
  }

  const accounts = await listAccounts();
  const scope = resolveAccountScope(params.account, accounts);
  const scopeParam = accountParam(scope);
  const accountName =
    scope.kind === "unassigned"
      ? "Unassigned"
      : scope.kind === "account"
        ? accounts.find((a) => a.id === scope.id)?.name
        : undefined;

  const rangeFrom = format(rangeStart, "yyyy-MM-dd");
  const rangeTo = format(rangeEnd, "yyyy-MM-dd");
  // The two counts answer different questions: the total decides whether
  // "Unassigned" belongs in the dropdown at all, the ranged one drives the
  // notice below — trades hidden from the period actually on screen.
  const [trades, unassignedTotal, unassignedInRange] = await Promise.all([
    listTradesForRange(rangeFrom, rangeTo, scope),
    countUnassignedTrades(),
    countUnassignedTrades({ from: rangeFrom, to: rangeTo }),
  ]);
  // The grid wants every fetched day (neighbouring months render greyed out);
  // the statistics and the trades tab want only the period itself.
  const days = computeDailySummaries(trades);
  const periodTrades = filterToPeriod(trades, periodPrefix);
  const perf = computePerformance(periodTrades);
  // periodPnl and perf.netPnl are the same number by construction — both
  // summations skip open and cancelled trades — so the total is stated once,
  // in the hero, with the open count shown separately to explain the gap
  // between it and periodTradeCount.
  const openCount = periodTrades.filter((t) => t.outcome === "open").length;
  const mixedCurrency = new Set(periodTrades.map((t) => t.currency)).size > 1;

  let periodPnl = 0;
  let periodTradeCount = 0;
  for (const [key, day] of days) {
    if (periodPrefix && !key.startsWith(periodPrefix)) continue;
    periodPnl += day.netPnl;
    periodTradeCount += day.tradeCount;
  }
  periodPnl = Math.round(periodPnl * 100) / 100;

  /**
   * Every control on this page rebuilds the whole query string, so state that
   * isn't overridden has to be carried forward explicitly — otherwise paging
   * to the next month would drop the account filter or bounce you off the
   * Trades tab. `null` clears a param (used by "Today" to drop the anchor).
   */
  function href(overrides: Record<string, string | null | undefined> = {}) {
    const merged: Record<string, string | null | undefined> = {
      view,
      anchor,
      account: scopeParam,
      tab: tab === "calendar" ? undefined : tab,
      ...overrides,
    };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const query = search.toString();
    return query ? `/app/dashboard?${query}` : "/app/dashboard";
  }

  // Day cells hand the calendar's exact state along, so anything reached from
  // a day — including a trade added there — can come back to this view. The
  // account rides on the path itself, not just the return link, or the day's
  // total would contradict the cell that was clicked.
  const dayHref = (key: string) =>
    withReturnPath(
      scopeParam ? `/app/day/${key}?account=${scopeParam}` : `/app/day/${key}`,
      href()
    );

  // Adding a trade while filtered should attribute it to the account you are
  // looking at — otherwise it lands elsewhere and vanishes from the very view
  // you added it in.
  const newTradeHref = withReturnPath(
    scopeParam
      ? `/app/trades/new?mode=quick&account=${scopeParam}`
      : "/app/trades/new?mode=quick",
    href()
  );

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
  type HeatCell = {
    inMonth: boolean;
    state: "profit" | "loss" | "breakeven" | "open" | "none";
  };
  const months =
    view === "year"
      ? Array.from({ length: 12 }, (_, i) => {
          const prefix = `${format(anchorDate, "yyyy")}-${String(i + 1).padStart(2, "0")}`;
          const monthStart = zonedDate(prefix, tz);
          const monthEnd = endOfMonth(monthStart);
          const gridStart = startOfWeek(monthStart, { weekStartsOn });
          const gridEnd = endOfWeek(monthEnd, { weekStartsOn });

          let netPnl = 0;
          let tradeCount = 0;
          const heatCells: HeatCell[] = [];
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
            heatCells.push({ inMonth, state });
          }

          return {
            prefix,
            label: format(monthStart, "MMM"),
            netPnl: Math.round(netPnl * 100) / 100,
            tradeCount,
            cells: heatCells,
          };
        })
      : [];

  const tradeRows = [...periodTrades].sort((a, b) =>
    a.trade_date < b.trade_date ? 1 : -1
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {/*
          Plain <Link className={buttonVariants(...)}> rather than <Button asChild>:
          LinkPendingMark must be a real React descendant of <Link> for
          useLinkStatus to see its context, and asChild routes the element
          through Base UI's render prop, which can break that chain silently.
        */}
        <div className="flex items-center gap-1">
          <Link
            href={href({ anchor: prevAnchor })}
            aria-label={`Previous ${view}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "size-9 lg:size-8"
            )}
          >
            <LinkPendingMark>
              <ChevronLeft className="size-4" aria-hidden />
            </LinkPendingMark>
          </Link>
          <Link
            href={href({ anchor: null })}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-9 lg:h-8"
            )}
          >
            Today
          </Link>
          <Link
            href={href({ anchor: nextAnchor })}
            aria-label={`Next ${view}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "size-9 lg:size-8"
            )}
          >
            <LinkPendingMark>
              <ChevronRight className="size-4" aria-hidden />
            </LinkPendingMark>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1" role="tablist">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              role="tab"
              aria-selected={v.key === view}
              // Switching the unit restarts at today — a week anchor is
              // meaningless as a year anchor.
              href={href({ view: v.key, anchor: null })}
              className={`${SEGMENT} ${v.key === view ? SEGMENT_ON : SEGMENT_OFF}`}
            >
              {v.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <AccountFilter
            accounts={accounts}
            value={scopeParam ?? ""}
            unassignedCount={unassignedTotal}
          />
          {view !== "year" && tab === "calendar" ? (
            <WeekendToggle show={showWeekends} />
          ) : null}
        </div>
      </div>

      {/*
        Filtering to an account uses `.eq("account_id", …)`, which never matches
        NULL — so a trade with no account silently disappears from every figure
        below. Saying so is the whole point: the dropdown option is only
        somewhere to look once you already suspect something is missing.
      */}
      {scope.kind === "account" && unassignedInRange > 0 ? (
        <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm">
          {unassignedInRange} trade{unassignedInRange === 1 ? "" : "s"} in this{" "}
          {view} {unassignedInRange === 1 ? "isn't" : "aren't"} assigned to an
          account, so {unassignedInRange === 1 ? "it isn't" : "they aren't"}{" "}
          counted here.{" "}
          <Link
            href={href({ account: UNASSIGNED_ACCOUNT })}
            className="font-medium underline underline-offset-4"
          >
            Show unassigned
          </Link>
        </p>
      ) : null}
      {scope.kind === "unassigned" ? (
        <p className="rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
          Trades that aren&apos;t assigned to any trading account. Open one and
          edit it to assign it.
        </p>
      ) : null}

      <CollapsibleStats defaultCollapsed={statsCollapsed}>
      {/*
        The period total — the page's only raw currency total; every Stat below
        it is a derived ratio or average, so the money lives here and the
        analysis lives there. Both sit inside the collapsible section so a user
        who wants a calmer dashboard can hide the numbers entirely.
      */}
      <Card className="py-5 lg:py-6">
        <CardContent className="flex flex-col gap-4 px-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6 lg:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Total P&amp;L
            </p>
            <p
              className={`mt-1.5 text-3xl font-semibold leading-tight tabular-nums sm:text-4xl lg:text-5xl ${pnlToneClass(periodPnl)}`}
            >
              {formatPnl(periodPnl, currency, locale)}
            </p>
          </div>
          <div className="shrink-0 text-sm text-muted-foreground lg:text-right">
            {periodTradeCount === 0 ? (
              <>
                <p>No trades in this {view}.</p>
                <Button asChild size="sm" variant="outline" className="mt-3">
                  <Link href={newTradeHref}>Add a trade</Link>
                </Button>
              </>
            ) : (
              <>
                <p className="tabular-nums">
                  {perf.sampleSize} closed trade
                  {perf.sampleSize === 1 ? "" : "s"}
                  {openCount > 0 ? ` · ${openCount} open` : ""}
                  {accountName ? ` · ${accountName}` : ""}
                </p>
                {openCount > 0 ? (
                  // The total counts closed trades only, so say so rather than
                  // letting the numbers appear not to add up.
                  <p className="mt-0.5 text-xs">
                    Open trades aren&apos;t included in the total.
                  </p>
                ) : null}
                {mixedCurrency ? (
                  <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                    Mixed currencies — totalled as {currency}.
                  </p>
                ) : null}
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {perf.sampleSize > 0 ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <Stat
            label="Win rate"
            value={perf.winRate !== null ? formatPercent(perf.winRate) : "—"}
            hint={`${perf.wins}W · ${perf.losses}L · ${perf.breakevens}BE`}
          />
          <Stat
            label="Profit factor"
            value={
              perf.profitFactor !== null ? perf.profitFactor.toFixed(2) : "—"
            }
            hint={
              perf.profitFactor === null ? "Needs at least one loss" : undefined
            }
          />
          <Stat
            label="Expectancy"
            value={
              perf.expectancy !== null
                ? formatPnl(perf.expectancy, currency, locale)
                : "—"
            }
            tone={
              perf.expectancy !== null ? pnlToneClass(perf.expectancy) : undefined
            }
            hint="Per closed trade"
          />
          <Stat
            label="Avg win / loss"
            value={`${perf.avgWin !== null ? formatPnl(perf.avgWin, currency, locale) : "—"} / ${
              perf.avgLoss !== null
                ? formatPnl(perf.avgLoss, currency, locale)
                : "—"
            }`}
          />
          <Stat
            label="Streak"
            value={
              perf.currentStreak === 0
                ? "—"
                : `${Math.abs(perf.currentStreak)} ${perf.currentStreak > 0 ? "wins" : "losses"}`
            }
            tone={
              perf.currentStreak > 0
                ? pnlToneClass(1)
                : perf.currentStreak < 0
                  ? pnlToneClass(-1)
                  : undefined
            }
          />
          {perf.rSampleSize > 0 ? (
            <Stat
              label="Avg R"
              value={`${perf.avgR}R`}
              hint={`${perf.rSampleSize} trade${perf.rSampleSize === 1 ? "" : "s"} with risk data`}
            />
          ) : null}
          {perf.ruleSampleSize > 0 ? (
            <Stat
              label="Rule adherence"
              value={formatPercent(perf.ruleAdherenceRate ?? 0)}
              hint={`${perf.ruleSampleSize} trade${perf.ruleSampleSize === 1 ? "" : "s"} tracked`}
            />
          ) : null}
        </div>
      ) : null}
      {perf.sampleSize > 0 && perf.sampleSize < 10 ? (
        <p className="text-xs text-muted-foreground">
          Small sample ({perf.sampleSize} trades) — treat these numbers as
          directional, not conclusive.
        </p>
      ) : null}
      </CollapsibleStats>

      <div className="flex gap-1 rounded-lg bg-muted p-1 lg:w-fit" role="tablist">
        {TABS.map((t) => (
          <Link
            key={t.key}
            role="tab"
            aria-selected={t.key === tab}
            href={href({ tab: t.key === "calendar" ? null : t.key })}
            className={`${SEGMENT} lg:px-8 ${t.key === tab ? SEGMENT_ON : SEGMENT_OFF}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "list" ? (
        tradeRows.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="font-medium">No trades in this {view}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Use the arrows above to look at another {view}.
            </p>
            <Button asChild className="mt-4">
              <Link href={newTradeHref}>Add a trade</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {tradeRows.map((trade) => (
              <li key={trade.id}>
                <Link
                  href={`/app/trades/${trade.id}`}
                  className="flex items-center gap-3 p-3 transition-colors hover:bg-accent active:bg-accent"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-medium">{trade.symbol}</span>
                    <Badge variant="secondary" className="ml-2 uppercase">
                      {trade.direction === "not_applicable"
                        ? "—"
                        : trade.direction}
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(trade.trade_date)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${pnlToneClass(trade.net_pnl)}`}
                  >
                    {formatPnl(trade.net_pnl, trade.currency, locale)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : view === "year" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {months.map((month) => (
            <Link
              key={month.prefix}
              href={href({ view: "month", anchor: month.prefix })}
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
        <>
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
                  href={dayHref(key)}
                  aria-label={`${formatDate(date)}: ${stateLabel}${day ? `, ${day.tradeCount} trades` : ""}`}
                  className={`flex flex-col rounded-lg border p-1.5 text-left transition-colors hover:bg-accent active:bg-accent ${
                    view === "week"
                      ? "min-h-28 lg:min-h-40 lg:p-3"
                      : "min-h-16 lg:min-h-24 lg:p-2"
                  } ${inPeriod ? "" : "opacity-40"} ${isToday ? "border-primary" : ""} ${
                    day ? dayCellClasses(day.netPnl, day.tradeCount, openOnly) : ""
                  }`}
                >
                  <span className="text-xs font-medium">
                    {view === "week" ? formatDateNoYear(date) : format(date, "d")}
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
                      href={dayHref(key)}
                      className={`flex items-center gap-3 p-4 transition-colors hover:bg-accent active:bg-accent ${
                        day
                          ? dayCellClasses(day.netPnl, day.tradeCount, openOnly)
                          : ""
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
                          {formatDateNoYear(date)}
                          {hasTrades && day
                            ? ` · ${day.tradeCount} trade${day.tradeCount === 1 ? "" : "s"}`
                            : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-semibold tabular-nums ${
                          hasTrades && day
                            ? pnlToneClass(day.netPnl)
                            : "text-muted-foreground"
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
        </>
      )}
    </div>
  );
}

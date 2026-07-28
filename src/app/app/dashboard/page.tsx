import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import { format, startOfMonth, subDays } from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";
import {
  listAccounts,
  listTradesForRange,
  resolveAccountId,
} from "@/lib/trades/queries";
import { computePerformance } from "@/lib/analytics/metrics";
import { formatPnl, formatPercent, pnlToneClass } from "@/lib/format";
import { AccountFilter } from "@/components/account/account-filter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Dashboard" };

const PERIODS = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "mtd", label: "MTD" },
  { key: "all", label: "All" },
] as const;

type PeriodKey = (typeof PERIODS)[number]["key"];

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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; account?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireOnboarded();
  const tz = ctx.preferences.timezone;
  const currency = ctx.preferences.default_currency;
  const locale = ctx.preferences.number_locale;

  const period: PeriodKey = (PERIODS.map((p) => p.key) as string[]).includes(
    params.period ?? ""
  )
    ? (params.period as PeriodKey)
    : "30d";

  const now = TZDate.tz(tz);
  const today = format(now, "yyyy-MM-dd");
  const from =
    period === "7d"
      ? format(subDays(now, 6), "yyyy-MM-dd")
      : period === "30d"
        ? format(subDays(now, 29), "yyyy-MM-dd")
        : period === "mtd"
          ? format(startOfMonth(now), "yyyy-MM-dd")
          : "1970-01-01";

  const accounts = await listAccounts();
  const accountId = resolveAccountId(params.account, accounts);
  // The period tabs rebuild their own hrefs, so carry the account across.
  const accountQuery = accountId ? `&account=${accountId}` : "";
  const accountName = accounts.find((a) => a.id === accountId)?.name;

  const trades = await listTradesForRange(from, today, accountId);
  const perf = computePerformance(trades);

  const recent = [...trades]
    .sort((a, b) => (a.trade_date < b.trade_date ? 1 : -1))
    .slice(0, 5);

  const greeting = ctx.profile.display_name || "trader";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Hey {greeting}
          </h1>
          <p className="text-sm text-muted-foreground">
            {from === "1970-01-01" ? "All time" : `${from} → ${today}`}
            {/* Every stat below is scoped to this account — say so, so an
                active filter can't be mistaken for a bad month. */}
            {accountName ? ` · ${accountName}` : ""}
          </p>
        </div>
        <Button asChild size="sm" className="lg:hidden">
          <Link href="/app/trades/new?mode=quick">Add trade</Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div
          className="flex flex-1 gap-1 rounded-lg bg-muted p-1 lg:flex-none lg:w-fit"
          role="tablist"
        >
          {PERIODS.map((p) => (
            <Link
              key={p.key}
              role="tab"
              aria-selected={p.key === period}
              href={`/app/dashboard?period=${p.key}${accountQuery}`}
              className={`flex-1 rounded-md px-3 py-1.5 text-center text-sm font-medium transition-colors lg:flex-none lg:px-6 ${
                p.key === period
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>
        <AccountFilter accounts={accounts} value={accountId ?? ""} />
      </div>

      {perf.sampleSize === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No closed trades in this period</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Log a trade and your stats will appear here.
          </p>
          <Button asChild className="mt-4">
            <Link href="/app/trades/new?mode=quick">Add your first trade</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <Stat
              label="Net P&L"
              value={formatPnl(perf.netPnl, currency, locale)}
              tone={pnlToneClass(perf.netPnl)}
              hint={`${perf.sampleSize} closed trade${perf.sampleSize === 1 ? "" : "s"}`}
            />
            <Stat
              label="Win rate"
              value={
                perf.winRate !== null ? formatPercent(perf.winRate) : "—"
              }
              hint={`${perf.wins}W · ${perf.losses}L · ${perf.breakevens}BE`}
            />
            <Stat
              label="Profit factor"
              value={
                perf.profitFactor !== null ? perf.profitFactor.toFixed(2) : "—"
              }
              hint={
                perf.profitFactor === null
                  ? "Needs at least one loss"
                  : undefined
              }
            />
            <Stat
              label="Expectancy"
              value={
                perf.expectancy !== null
                  ? formatPnl(perf.expectancy, currency, locale)
                  : "—"
              }
              tone={perf.expectancy !== null ? pnlToneClass(perf.expectancy) : undefined}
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
          {perf.sampleSize < 10 ? (
            <p className="text-xs text-muted-foreground">
              Small sample ({perf.sampleSize} trades) — treat these numbers as
              directional, not conclusive.
            </p>
          ) : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">Recent trades</h2>
              <Link
                href="/app/trades"
                className="text-sm text-muted-foreground underline-offset-4 hover:underline"
              >
                See all
              </Link>
            </div>
            <ul className="divide-y rounded-xl border">
              {recent.map((trade) => (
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
                        {trade.trade_date}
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
          </div>
        </>
      )}
    </div>
  );
}

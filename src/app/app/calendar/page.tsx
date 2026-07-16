import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";
import { listTradesForRange } from "@/lib/trades/queries";
import { computeDailySummaries } from "@/lib/analytics/metrics";
import { formatPnl, pnlToneClass } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Calendar" };

function weekStartIndex(pref: string): 0 | 1 | 6 {
  if (pref === "sunday") return 0;
  if (pref === "saturday") return 6;
  return 1;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireOnboarded();
  const tz = ctx.preferences.timezone;
  const locale = ctx.preferences.number_locale;
  const currency = ctx.preferences.default_currency;
  const showWeekends = ctx.preferences.show_weekends;
  const weekStartsOn = weekStartIndex(ctx.preferences.week_starts_on);

  const now = TZDate.tz(tz);
  const monthAnchor =
    params.month && /^\d{4}-\d{2}$/.test(params.month)
      ? new TZDate(`${params.month}-01T00:00:00`, tz)
      : now;

  const gridStart = startOfWeek(startOfMonth(monthAnchor), { weekStartsOn });
  const gridEnd = endOfWeek(endOfMonth(monthAnchor), { weekStartsOn });

  const trades = await listTradesForRange(
    format(gridStart, "yyyy-MM-dd"),
    format(gridEnd, "yyyy-MM-dd")
  );
  const days = computeDailySummaries(trades);

  const cells: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) {
    const dow = d.getDay();
    if (!showWeekends && (dow === 0 || dow === 6)) continue;
    cells.push(d);
  }

  const columns = showWeekends ? 7 : 5;
  const headers = cells.slice(0, columns).map((d) => format(d, "EEE"));
  const todayKey = format(now, "yyyy-MM-dd");
  const prevMonth = format(addMonths(monthAnchor, -1), "yyyy-MM");
  const nextMonth = format(addMonths(monthAnchor, 1), "yyyy-MM");

  // Month totals from visible month days only.
  let monthPnl = 0;
  let monthTrades = 0;
  for (const [key, day] of days) {
    if (key.startsWith(format(monthAnchor, "yyyy-MM"))) {
      monthPnl += day.netPnl;
      monthTrades += day.tradeCount;
    }
  }
  monthPnl = Math.round(monthPnl * 100) / 100;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {format(monthAnchor, "MMMM yyyy")}
          </h1>
          <p className={`text-sm tabular-nums ${pnlToneClass(monthPnl)}`}>
            {monthTrades > 0
              ? `${formatPnl(monthPnl, currency, locale)} · ${monthTrades} trades`
              : "No trades this month"}
          </p>
        </div>
        <div className="flex gap-1">
          <Button asChild variant="outline" size="sm">
            <Link
              href={`/app/calendar?month=${prevMonth}`}
              aria-label="Previous month"
            >
              ←
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/app/calendar">Today</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link
              href={`/app/calendar?month=${nextMonth}`}
              aria-label="Next month"
            >
              →
            </Link>
          </Button>
        </div>
      </div>

      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {headers.map((h) => (
          <div
            key={h}
            className="pb-1 text-center text-xs font-medium text-muted-foreground"
          >
            {h}
          </div>
        ))}
        {cells.map((date) => {
          const key = format(date, "yyyy-MM-dd");
          const inMonth = isSameMonth(date, monthAnchor);
          const day = days.get(key);
          const isToday = key === todayKey;

          let stateLabel = "No trades";
          let tone = "";
          if (day && day.tradeCount > 0) {
            if (day.hasOpenTrades && day.netPnl === 0) {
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
              className={`flex min-h-16 flex-col rounded-lg border p-1.5 text-left transition-colors hover:bg-accent lg:min-h-24 lg:p-2 ${
                inMonth ? "" : "opacity-40"
              } ${isToday ? "border-primary" : ""} ${
                day && day.tradeCount > 0
                  ? day.netPnl > 0
                    ? "bg-emerald-500/10"
                    : day.netPnl < 0
                      ? "bg-red-500/10"
                      : "bg-muted"
                  : ""
              }`}
            >
              <span className="text-xs font-medium">{format(date, "d")}</span>
              {day && day.tradeCount > 0 ? (
                <span className="mt-auto">
                  <span
                    className={`block truncate text-[11px] font-semibold tabular-nums lg:text-sm ${tone}`}
                  >
                    {day.hasOpenTrades && day.netPnl === 0
                      ? "open"
                      : formatPnl(day.netPnl, currency, locale).replace(
                          /\.\d+$/,
                          ""
                        )}
                  </span>
                  <span className="block text-[10px] text-muted-foreground">
                    {day.tradeCount}t
                  </span>
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        Weekends are {showWeekends ? "shown" : "hidden"} — change this in{" "}
        <Link href="/app/settings/preferences" className="underline underline-offset-4">
          Settings
        </Link>
        .
      </p>
    </div>
  );
}

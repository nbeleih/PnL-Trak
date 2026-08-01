import Link from "next/link";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { computePerformance } from "@/lib/analytics/metrics";
import {
  accountParam,
  listAccounts,
  listTradesForDate,
  resolveAccountScope,
} from "@/lib/trades/queries";
import { formatDate, formatPnl, pnlToneClass } from "@/lib/format";
import { safeReturnPath, withReturnPath } from "@/lib/nav/return-path";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Day" };

export default async function DayPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  // `account` scopes the figures the same way the calendar cell that linked
  // here was scoped; without it this page's total contradicts that cell.
  searchParams: Promise<{ from?: string; account?: string }>;
}) {
  const [{ date }, { from, account }] = await Promise.all([params, searchParams]);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();

  // The calendar the user came from, so both the Calendar button and anything
  // added here return to that exact view rather than the default month.
  const calendarHref = safeReturnPath(from) ?? "/app/dashboard";

  const ctx = await requireOnboarded();
  const supabase = await createClient();
  const locale = ctx.preferences.number_locale;
  const currency = ctx.preferences.default_currency;

  const accounts = await listAccounts();
  const scope = resolveAccountScope(account, accounts);
  const scopeParam = accountParam(scope);
  const accountName =
    scope.kind === "unassigned"
      ? "Unassigned"
      : scope.kind === "account"
        ? accounts.find((a) => a.id === scope.id)?.name
        : undefined;

  const [trades, journalRes] = await Promise.all([
    listTradesForDate(date, scope),
    supabase
      .from("daily_journals")
      .select("*")
      .eq("workspace_id", ctx.workspace.id)
      .eq("journal_date", date)
      .maybeSingle(),
  ]);

  const journal = journalRes.data;
  const perf = computePerformance(
    trades.map((t) => ({ ...t, trade_date: date }))
  );

  return (
    <div className="space-y-5 lg:mx-auto lg:w-full lg:max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {`${format(parseISO(date), "EEEE")}, ${formatDate(date)}`}
          </h1>
          <p
            className={`text-sm font-medium tabular-nums ${pnlToneClass(perf.netPnl)}`}
          >
            {perf.sampleSize > 0
              ? `${formatPnl(perf.netPnl, currency, locale)} · ${perf.sampleSize} closed trade${perf.sampleSize === 1 ? "" : "s"}`
              : "No closed trades"}
            {accountName ? ` · ${accountName}` : ""}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={calendarHref}>Calendar</Link>
        </Button>
      </div>

      <div className="flex gap-2">
        <Button asChild size="sm">
          <Link
            href={withReturnPath(
              `/app/trades/new?mode=quick&date=${date}${
                scopeParam ? `&account=${scopeParam}` : ""
              }`,
              calendarHref
            )}
          >
            Add trade
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href={`/app/journal/${date}`}>
            {journal ? "Edit journal" : "Add journal"}
          </Link>
        </Button>
      </div>

      {journal ? (
        <div className="space-y-2 rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Daily journal</p>
            {journal.daily_rating ? (
              <Badge variant="secondary">{journal.daily_rating}/5</Badge>
            ) : null}
          </div>
          {journal.premarket_plan ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Plan: </span>
              {journal.premarket_plan}
            </p>
          ) : null}
          {journal.eod_review ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Review: </span>
              {journal.eod_review}
            </p>
          ) : null}
          {journal.lessons_learned ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Lessons: </span>
              {journal.lessons_learned}
            </p>
          ) : null}
        </div>
      ) : null}

      {trades.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nothing journaled for this day yet.
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {trades.map((trade) => (
            <li key={trade.id}>
              <Link
                href={withReturnPath(`/app/trades/${trade.id}`, calendarHref)}
                className="flex items-center gap-3 p-4 transition-colors hover:bg-accent active:bg-accent"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{trade.symbol}</span>
                    <Badge variant="secondary" className="uppercase">
                      {trade.direction === "not_applicable"
                        ? "—"
                        : trade.direction}
                    </Badge>
                  </div>
                  {trade.notes ? (
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {trade.notes}
                    </p>
                  ) : null}
                </div>
                <span
                  className={`shrink-0 font-semibold tabular-nums ${pnlToneClass(trade.net_pnl)}`}
                >
                  {formatPnl(trade.net_pnl, trade.currency, locale)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

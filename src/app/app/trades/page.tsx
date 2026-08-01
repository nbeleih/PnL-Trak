import Link from "next/link";

import { requireOnboarded } from "@/lib/auth/context";
import {
  accountParam,
  countUnassignedTrades,
  listAccounts,
  listTrades,
  resolveAccountScope,
} from "@/lib/trades/queries";
import { formatDate, formatPnl, pnlToneClass } from "@/lib/format";
import { AccountFilter } from "@/components/account/account-filter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TradeFiltersBar } from "@/components/trades/trade-filters";
import { resolveUserSymbols } from "@/lib/trades/symbols";

export const metadata = { title: "Trades" };

const outcomeLabels: Record<string, string> = {
  take_profit: "TP",
  stop_loss: "SL",
  partial_profit: "Partial",
  breakeven: "BE",
  manual_close: "Manual",
  open: "Open",
  cancelled: "Cancelled",
};

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{
    symbol?: string;
    direction?: string;
    outcome?: string;
    account?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const ctx = await requireOnboarded();
  const page = Number.parseInt(params.page ?? "1", 10) || 1;

  const accounts = await listAccounts();
  const scope = resolveAccountScope(params.account, accounts);

  const [{ trades, total, pageSize }, unassignedTotal] = await Promise.all([
    listTrades({
      symbol: params.symbol,
      direction: params.direction,
      outcome: params.outcome,
      account: scope,
      page,
    }),
    countUnassignedTrades(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4 lg:mx-auto lg:w-full lg:max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Trades</h1>
          <p className="text-sm text-muted-foreground">
            {total} trade{total === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/app/trades/export" download>
              Export CSV
            </a>
          </Button>
          <Button asChild size="sm">
            <Link href="/app/trades/new">Add</Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TradeFiltersBar
          defaults={{
            symbol: params.symbol ?? "",
            direction: params.direction ?? "all",
            outcome: params.outcome ?? "all",
          }}
          symbols={resolveUserSymbols(ctx.preferences.symbols)}
        />
        {/*
          Filtering to Unassigned here is how a stray trade gets fixed: find
          them in this list, open one, and set its account.
        */}
        <AccountFilter
          accounts={accounts}
          value={accountParam(scope) ?? ""}
          unassignedCount={unassignedTotal}
          className="h-9 w-40"
        />
      </div>

      {trades.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No trades found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {params.symbol ||
            params.direction ||
            params.outcome ||
            params.account
              ? "Try clearing the filters."
              : "Log your first trade to start building your edge."}
          </p>
          <Button asChild className="mt-4">
            <Link href="/app/trades/new?mode=quick">Add a trade</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {trades.map((trade) => {
            const setup = trade.trade_setup_links.find((l) => l.is_primary)
              ?.trade_setups?.name;
            return (
              <li key={trade.id}>
                <Link
                  href={`/app/trades/${trade.id}`}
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
                      <Badge variant="outline">
                        {outcomeLabels[trade.outcome] ?? trade.outcome}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {formatDate(trade.trade_date)}
                      {setup ? ` · ${setup}` : ""}
                      {trade.notes ? ` · ${trade.notes}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${pnlToneClass(trade.net_pnl)}`}
                  >
                    {formatPnl(
                      trade.net_pnl,
                      trade.currency,
                      ctx.preferences.number_locale
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <Button
            asChild
            variant="outline"
            size="sm"
            disabled={page <= 1}
            aria-disabled={page <= 1}
          >
            <Link
              href={{
                pathname: "/app/trades",
                query: { ...params, page: page - 1 },
              }}
            >
              Previous
            </Link>
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            asChild
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            aria-disabled={page >= totalPages}
          >
            <Link
              href={{
                pathname: "/app/trades",
                query: { ...params, page: page + 1 },
              }}
            >
              Next
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

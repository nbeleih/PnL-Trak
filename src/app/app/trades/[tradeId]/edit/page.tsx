import { notFound } from "next/navigation";

import { requireOnboarded } from "@/lib/auth/context";
import { updateTrade } from "@/lib/trades/actions";
import {
  getTrade,
  listAccounts,
  listTradeTaxonomyOptions,
} from "@/lib/trades/queries";
import { safeReturnPath } from "@/lib/nav/return-path";
import { resolveUserSymbols } from "@/lib/trades/symbols";
import { formatDate } from "@/lib/format";
import { TradeForm } from "@/components/trades/trade-form";

export const metadata = { title: "Edit trade" };

function toTimeInput(iso: string | null, timezone: string): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export default async function EditTradePage({
  params,
  searchParams,
}: {
  params: Promise<{ tradeId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ tradeId }, { from }] = await Promise.all([params, searchParams]);
  const [trade, accounts, taxonomy] = await Promise.all([
    getTrade(tradeId),
    listAccounts(),
    listTradeTaxonomyOptions(),
  ]);
  if (!trade) notFound();

  const ctx = await requireOnboarded();
  const tz = ctx.preferences.timezone;

  const primarySetup = trade.trade_setup_links.find((l) => l.is_primary)
    ?.trade_setups?.name;

  const boundAction = updateTrade.bind(null, trade.id);

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Edit trade</h1>
        <p className="text-sm text-muted-foreground">
          {trade.symbol} · {formatDate(trade.trade_date)}
        </p>
      </div>
      <TradeForm
        action={boundAction}
        defaults={{
          tradeDate: trade.trade_date,
          symbol: trade.symbol,
          direction: trade.direction,
          outcome: trade.outcome,
          pnlAmount: String(trade.net_pnl),
          fees: trade.fees !== 0 ? String(trade.fees) : "",
          riskAmount: trade.risk_amount !== null ? String(trade.risk_amount) : "",
          entryPrice: trade.entry_price !== null ? String(trade.entry_price) : "",
          exitPrice: trade.exit_price !== null ? String(trade.exit_price) : "",
          stopPrice: trade.stop_price !== null ? String(trade.stop_price) : "",
          targetPrice:
            trade.target_price !== null ? String(trade.target_price) : "",
          positionSize:
            trade.position_size !== null ? String(trade.position_size) : "",
          entryTime: toTimeInput(trade.entry_time, tz),
          exitTime: toTimeInput(trade.exit_time, tz),
          accountId: trade.account_id ?? undefined,
          setupName: primarySetup ?? "",
          strategyName: trade.strategies?.name ?? "",
          notes: trade.notes ?? "",
          followedRules:
            trade.followed_rules === null
              ? "unset"
              : trade.followed_rules
                ? "yes"
                : "no",
          emotionBefore: trade.emotion_before ?? "",
          emotionDuring: trade.emotion_during ?? "",
          confidence: trade.confidence !== null ? String(trade.confidence) : "",
        }}
        accounts={accounts}
        symbols={resolveUserSymbols(ctx.preferences.symbols)}
        setupOptions={taxonomy.setups}
        strategyOptions={taxonomy.strategies}
        mode="full"
        submitLabel="Save changes"
        returnPath={safeReturnPath(from)}
      />
    </div>
  );
}

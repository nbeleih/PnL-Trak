import Link from "next/link";
import { notFound } from "next/navigation";

import { requireOnboarded } from "@/lib/auth/context";
import { getTrade } from "@/lib/trades/queries";
import { formatDate, formatPnl, formatMoney, pnlToneClass } from "@/lib/format";
import {
  returnLabel,
  safeReturnPath,
  withReturnPath,
} from "@/lib/nav/return-path";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DeleteTradeButton } from "@/components/trades/delete-trade-button";

export const metadata = { title: "Trade" };

const outcomeLabels: Record<string, string> = {
  take_profit: "Take profit",
  stop_loss: "Stop loss",
  partial_profit: "Partial profit",
  breakeven: "Breakeven",
  manual_close: "Manual close",
  open: "Open",
  cancelled: "Cancelled",
};

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

export default async function TradeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ tradeId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ tradeId }, { from }] = await Promise.all([params, searchParams]);
  const ctx = await requireOnboarded();
  const trade = await getTrade(tradeId);
  if (!trade) notFound();

  // Reached from a calendar day? Back means that calendar, not the trade list.
  const backHref = safeReturnPath(from) ?? "/app/trades";

  const locale = ctx.preferences.number_locale;
  const setups = trade.trade_setup_links
    .map((l) => l.trade_setups?.name)
    .filter(Boolean) as string[];

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">
              {trade.symbol}
            </h1>
            <Badge variant="secondary" className="uppercase">
              {trade.direction === "not_applicable" ? "—" : trade.direction}
            </Badge>
            <Badge variant="outline">
              {outcomeLabels[trade.outcome] ?? trade.outcome}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{formatDate(trade.trade_date)}</p>
        </div>
        <span
          className={`text-2xl font-semibold tabular-nums ${pnlToneClass(trade.net_pnl)}`}
        >
          {formatPnl(trade.net_pnl, trade.currency, locale)}
        </span>
      </div>

      <div className="flex gap-2">
        <Button asChild variant="outline" size="sm">
          <Link
            href={withReturnPath(
              `/app/trades/${trade.id}/edit`,
              safeReturnPath(from)
            )}
          >
            Edit
          </Link>
        </Button>
        <DeleteTradeButton tradeId={trade.id} />
      </div>

      {setups.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {setups.map((name) => (
            <Badge key={name}>{name}</Badge>
          ))}
        </div>
      ) : null}

      {trade.notes ? (
        <div className="rounded-xl border p-4">
          <p className="mb-1 text-sm font-medium">Notes</p>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {trade.notes}
          </p>
        </div>
      ) : null}

      <div>
        <p className="mb-1 text-sm font-medium">Details</p>
        <dl className="rounded-xl border px-4">
          <Detail
            label="Gross P&L"
            value={
              trade.gross_pnl !== null
                ? formatMoney(trade.gross_pnl, trade.currency, locale)
                : null
            }
          />
          <Detail
            label="Fees"
            value={
              trade.fees !== 0
                ? formatMoney(trade.fees, trade.currency, locale)
                : null
            }
          />
          <Detail
            label="Risk"
            value={
              trade.risk_amount !== null
                ? formatMoney(trade.risk_amount, trade.currency, locale)
                : null
            }
          />
          <Detail
            label="R-multiple"
            value={trade.r_multiple !== null ? `${trade.r_multiple}R` : null}
          />
          <Detail label="Entry price" value={trade.entry_price} />
          <Detail label="Exit price" value={trade.exit_price} />
          <Detail label="Stop price" value={trade.stop_price} />
          <Detail label="Target price" value={trade.target_price} />
          <Detail label="Size" value={trade.position_size} />
          <Detail
            label="Followed rules"
            value={
              trade.followed_rules === null
                ? null
                : trade.followed_rules
                  ? "Yes"
                  : "No"
            }
          />
          <Detail label="Emotion before" value={trade.emotion_before} />
          <Detail label="Emotion during" value={trade.emotion_during} />
          <Detail
            label="Confidence"
            value={trade.confidence !== null ? `${trade.confidence}/5` : null}
          />
          <Detail label="Source" value={trade.import_source} />
        </dl>
      </div>

      <Separator />
      <Button asChild variant="ghost" size="sm">
        <Link href={backHref}>← {returnLabel(backHref)}</Link>
      </Button>
    </div>
  );
}

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";
import { createTrade } from "@/lib/trades/actions";
import {
  NO_ACCOUNT,
  defaultAccountId,
  listAccounts,
  listTradeTaxonomyOptions,
  resolveAccountScope,
} from "@/lib/trades/queries";
import { safeReturnPath } from "@/lib/nav/return-path";
import { resolveUserSymbols } from "@/lib/trades/symbols";
import { TradeForm } from "@/components/trades/trade-form";

export const metadata = { title: "New trade" };

export default async function NewTradePage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    date?: string;
    from?: string;
    account?: string;
  }>;
}) {
  const [ctx, accounts, taxonomy, params] = await Promise.all([
    requireOnboarded(),
    listAccounts(),
    listTradeTaxonomyOptions(),
    searchParams,
  ]);

  const mode = params.mode === "quick" ? "quick" : "full";
  const today = format(
    TZDate.tz(ctx.preferences.timezone),
    "yyyy-MM-dd"
  );
  const tradeDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : today;

  // Whatever the user was filtered to wins; otherwise the workspace default.
  // Resolved here rather than in the form so the client component doesn't have
  // to import the server-only query module.
  const scope = resolveAccountScope(params.account, accounts);
  const accountId =
    scope.kind === "account"
      ? scope.id
      : scope.kind === "unassigned"
        ? NO_ACCOUNT
        : defaultAccountId(accounts);

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === "quick" ? "Quick trade" : "New trade"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === "quick"
            ? "Just the essentials — expand for more."
            : "Log everything about the trade."}
        </p>
      </div>
      <TradeForm
        action={createTrade}
        defaults={{ tradeDate, accountId }}
        accounts={accounts}
        symbols={resolveUserSymbols(ctx.preferences.symbols)}
        setupOptions={taxonomy.setups}
        strategyOptions={taxonomy.strategies}
        mode={mode}
        submitLabel="Save trade"
        returnPath={safeReturnPath(params.from)}
      />
    </div>
  );
}

import { requireOnboarded } from "@/lib/auth/context";
import { listAccounts } from "@/lib/trades/queries";
import { AccountsManager } from "./accounts-manager";

export const metadata = { title: "Trading accounts" };

export default async function AccountsPage() {
  const ctx = await requireOnboarded();
  const accounts = await listAccounts();

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Trading accounts
        </h1>
        <p className="text-sm text-muted-foreground">
          Trades can be attributed to an account for per-account stats.
        </p>
      </div>
      <AccountsManager
        accounts={accounts}
        defaultCurrency={ctx.preferences.default_currency}
      />
    </div>
  );
}

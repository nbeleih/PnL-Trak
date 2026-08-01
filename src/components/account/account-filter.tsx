"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UNASSIGNED_ACCOUNT } from "@/lib/trades/accounts";

export type AccountOption = { id: string; name: string };

const ALL = "all";

/**
 * Scopes a page's figures to one trading account.
 *
 * Reads and rewrites the `account` search param rather than holding local
 * state, so the choice survives refreshes, is shareable, and — because the
 * whole existing param string is carried over — never clobbers the calendar's
 * view/anchor or the dashboard's period.
 */
export function AccountFilter({
  accounts,
  value,
  unassignedCount,
  className,
}: {
  accounts: AccountOption[];
  /** Selected account id, `"unassigned"`, or "" for all. */
  value: string;
  /**
   * Trades with no account at all. They can't appear under any account (`.eq`
   * skips NULLs), so the option only earns its place when some exist — or when
   * it's already selected, so a bookmarked URL still reads correctly.
   */
  unassignedCount?: number;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // With no accounts set up, "All accounts" is the only possible answer.
  if (accounts.length === 0) return null;

  const showUnassigned =
    (unassignedCount ?? 0) > 0 || value === UNASSIGNED_ACCOUNT;

  const items = {
    [ALL]: "All accounts",
    ...Object.fromEntries(accounts.map((account) => [account.id, account.name])),
    ...(showUnassigned ? { [UNASSIGNED_ACCOUNT]: "Unassigned" } : {}),
  };

  function select(next: string) {
    const params = new URLSearchParams(searchParams);
    if (next && next !== ALL) params.set("account", next);
    else params.delete("account");
    // Row counts change with the account, so a page number from the previous
    // selection may no longer exist. Harmless on the calendar, which has no
    // `page` param; load-bearing on /app/trades.
    params.delete("page");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <Select
      items={items}
      value={value || ALL}
      onValueChange={(next) => select(next ?? ALL)}
    >
      <SelectTrigger
        className={className ?? "h-9 w-44 lg:h-8"}
        aria-label="Filter by trading account"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        <SelectItem value={ALL}>All accounts</SelectItem>
        {accounts.map((account) => (
          <SelectItem key={account.id} value={account.id}>
            {account.name}
          </SelectItem>
        ))}
        {showUnassigned ? (
          <SelectItem value={UNASSIGNED_ACCOUNT}>Unassigned</SelectItem>
        ) : null}
      </SelectContent>
    </Select>
  );
}

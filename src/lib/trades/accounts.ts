/**
 * Pure account-filter logic, deliberately kept out of `queries.ts`: that module
 * reaches `next/headers` through the Supabase server client, so anything the
 * `AccountFilter` client component needs has to live somewhere server-free.
 */

/** The `?account=` sentinel for "trades with no account at all". */
export const UNASSIGNED_ACCOUNT = "unassigned"

/**
 * The trade form's "No account" option. A distinct, non-empty value because
 * the Select needs one, and because an empty string is indistinguishable from
 * "the field wasn't rendered" once it reaches FormData.
 */
export const NO_ACCOUNT = "none"

/**
 * The three things `?account=` can mean. A union rather than a nullable id
 * because "no account" and "every account" narrow the query differently —
 * `.is("account_id", null)` versus no filter at all — and a bare string
 * sentinel would silently reach `.eq("account_id", "unassigned")` (a Postgres
 * error) the first time a branch was forgotten.
 */
export type AccountScope =
  | { kind: "all" }
  | { kind: "unassigned" }
  | { kind: "account"; id: string }

/**
 * Resolves an `?account=` search param against the accounts the caller owns.
 * Checking membership (rather than just UUID shape) keeps a stale bookmark or
 * hand-edited URL from either erroring the query or silently showing an empty
 * period — an unknown id falls back to "all".
 */
export function resolveAccountScope(
  param: string | undefined,
  accounts: { id: string }[]
): AccountScope {
  if (!param || param === "all") return { kind: "all" }
  if (param === UNASSIGNED_ACCOUNT) return { kind: "unassigned" }
  return accounts.some((account) => account.id === param)
    ? { kind: "account", id: param }
    : { kind: "all" }
}

/** Serialises a scope back into `?account=`; undefined means omit the param. */
export function accountParam(scope: AccountScope): string | undefined {
  if (scope.kind === "all") return undefined
  return scope.kind === "unassigned" ? UNASSIGNED_ACCOUNT : scope.id
}

/**
 * The account a new trade should land on when nothing else says otherwise.
 * `is_default` first (onboarding sets it), else the oldest account —
 * `createAccount` never sets `is_default`, so a workspace whose accounts were
 * all added from /app/accounts has no flagged default and still needs one.
 *
 * Mirrors the `order by is_default desc, created_at` in migration 0018's
 * backfill; the two must not drift.
 */
export function defaultAccountId(
  accounts: { id: string; is_default?: boolean }[]
): string | undefined {
  return (accounts.find((account) => account.is_default) ?? accounts[0])?.id
}

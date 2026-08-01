import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import type { Tables } from "@/lib/database.types"
import type { AccountScope } from "@/lib/trades/accounts"
import { tradeDirectionValues, tradeOutcomeValues } from "@/lib/trades/schema"
import { isKnownSymbol } from "@/lib/trades/symbols"

// Re-exported so server callers can pull the scope helpers and the queries that
// consume them from one place; the canonical definitions live in accounts.ts
// because AccountFilter is a client component and this module is server-only.
export {
  NO_ACCOUNT,
  UNASSIGNED_ACCOUNT,
  accountParam,
  defaultAccountId,
  resolveAccountScope,
  type AccountScope,
} from "@/lib/trades/accounts"

export type TradeWithSetups = Tables<"trades"> & {
  trade_setup_links: { is_primary: boolean; trade_setups: { id: string; name: string } | null }[]
  /** Present only where the query embeds it (e.g. the edit form). */
  strategies?: { name: string } | null
}

export type TradeFilters = {
  from?: string
  to?: string
  symbol?: string
  direction?: string
  outcome?: string
  /** Defaults to every account, unassigned trades included. */
  account?: AccountScope
  page?: number
}

export const TRADES_PAGE_SIZE = 25

export async function listTrades(filters: TradeFilters = {}) {
  const ctx = await getUserContext()
  const supabase = await createClient()

  let query = supabase
    .from("trades")
    .select(
      "*, trade_setup_links(is_primary, trade_setups(id, name))",
      { count: "exact" }
    )
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .order("trade_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (filters.from) query = query.gte("trade_date", filters.from)
  if (filters.to) query = query.lte("trade_date", filters.to)
  // Any catalog symbol, not just the user's current picks — narrowing the
  // picker shouldn't make older trades unfilterable.
  if (filters.symbol && isKnownSymbol(filters.symbol)) {
    query = query.eq("symbol", filters.symbol)
  }
  if (
    filters.direction &&
    (tradeDirectionValues as readonly string[]).includes(filters.direction)
  ) {
    query = query.eq(
      "direction",
      filters.direction as (typeof tradeDirectionValues)[number]
    )
  }
  if (
    filters.outcome &&
    (tradeOutcomeValues as readonly string[]).includes(filters.outcome)
  ) {
    query = query.eq(
      "outcome",
      filters.outcome as (typeof tradeOutcomeValues)[number]
    )
  }
  // Same three-way semantics as listTradesForRange; see AccountScope.
  const account = filters.account
  if (account?.kind === "account") query = query.eq("account_id", account.id)
  else if (account?.kind === "unassigned") query = query.is("account_id", null)

  const page = Math.max(1, filters.page ?? 1)
  const fromIdx = (page - 1) * TRADES_PAGE_SIZE
  query = query.range(fromIdx, fromIdx + TRADES_PAGE_SIZE - 1)

  const { data, count, error } = await query
  if (error) throw error
  return {
    trades: (data ?? []) as TradeWithSetups[],
    total: count ?? 0,
    page,
    pageSize: TRADES_PAGE_SIZE,
  }
}

export async function getTrade(tradeId: string) {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data } = await supabase
    .from("trades")
    .select(
      "*, trade_setup_links(is_primary, trade_setups(id, name)), strategies(name)"
    )
    .eq("id", tradeId)
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .maybeSingle()

  return data as TradeWithSetups | null
}

/**
 * Deduplicates names case-insensitively, keeping the first-seen casing, then
 * sorts them so the picker order is stable.
 */
function mergeNames(...groups: (string | null | undefined)[][]): string[] {
  const seen = new Map<string, string>()
  for (const group of groups) {
    for (const raw of group) {
      const name = raw?.trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (!seen.has(key)) seen.set(key, name)
    }
  }
  return [...seen.values()].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  )
}

/**
 * The names a trade can be tagged with, drawn from BOTH places the user thinks
 * of as "my setups / my strategies": the tag tables that drive analytics, and
 * the knowledge-base definitions that teach the AI. Merging them here is what
 * makes a strategy typed into the knowledge base selectable on the trade form —
 * and because saving a trade upserts the matching tag by name, picking one
 * unifies the two sides automatically.
 */
export async function listTradeTaxonomyOptions(): Promise<{
  setups: string[]
  strategies: string[]
}> {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const [setupsRes, strategiesRes, defsRes] = await Promise.all([
    supabase
      .from("trade_setups")
      .select("name")
      .eq("workspace_id", ctx.workspace.id)
      .is("archived_at", null),
    supabase
      .from("strategies")
      .select("name")
      .eq("workspace_id", ctx.workspace.id)
      .is("archived_at", null),
    supabase
      .from("knowledge_entries")
      .select("title, entry_type")
      .eq("workspace_id", ctx.workspace.id)
      .is("archived_at", null)
      .in("entry_type", ["setup_definition", "strategy_overview"]),
  ])

  const defs = defsRes.data ?? []
  return {
    setups: mergeNames(
      (setupsRes.data ?? []).map((r) => r.name),
      defs
        .filter((d) => d.entry_type === "setup_definition")
        .map((d) => d.title)
    ),
    strategies: mergeNames(
      (strategiesRes.data ?? []).map((r) => r.name),
      defs
        .filter((d) => d.entry_type === "strategy_overview")
        .map((d) => d.title)
    ),
  }
}

export async function listAccounts() {
  const ctx = await getUserContext()
  const supabase = await createClient()
  const { data } = await supabase
    .from("trading_accounts")
    .select("id, name, currency, is_default")
    .eq("workspace_id", ctx.workspace.id)
    .is("archived_at", null)
    .order("created_at")
  return data ?? []
}

/**
 * `{ kind: "all" }` spans every account *including* trades that were never
 * assigned to one; `{ kind: "unassigned" }` shows only those. `.eq` on a
 * nullable column silently drops the NULLs, which is exactly why "unassigned"
 * needs its own `.is(…, null)` branch rather than a magic id.
 */
export async function listTradesForRange(
  from: string,
  to: string,
  scope: AccountScope = { kind: "all" }
) {
  const ctx = await getUserContext()
  const supabase = await createClient()
  let query = supabase
    .from("trades")
    .select(
      "id, trade_date, net_pnl, outcome, r_multiple, followed_rules, symbol, direction, currency"
    )
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .gte("trade_date", from)
    .lte("trade_date", to)

  if (scope.kind === "account") query = query.eq("account_id", scope.id)
  else if (scope.kind === "unassigned") query = query.is("account_id", null)

  const { data, error } = await query.order("trade_date")
  if (error) throw error
  return data ?? []
}

/** The day view's trades. Same account semantics as `listTradesForRange`. */
export async function listTradesForDate(
  date: string,
  scope: AccountScope = { kind: "all" }
) {
  const ctx = await getUserContext()
  const supabase = await createClient()
  let query = supabase
    .from("trades")
    .select(
      "id, symbol, direction, outcome, net_pnl, currency, notes, r_multiple, followed_rules, trade_date"
    )
    .eq("workspace_id", ctx.workspace.id)
    .eq("trade_date", date)
    .is("deleted_at", null)

  if (scope.kind === "account") query = query.eq("account_id", scope.id)
  else if (scope.kind === "unassigned") query = query.is("account_id", null)

  const { data } = await query.order("created_at")
  return data ?? []
}

/**
 * How many trades the account filter would hide. `head: true` so this costs a
 * count rather than rows. Range-less answers "does Unassigned belong in the
 * dropdown at all"; ranged drives the calendar's notice.
 */
export async function countUnassignedTrades(range?: {
  from: string
  to: string
}) {
  const ctx = await getUserContext()
  const supabase = await createClient()
  let query = supabase
    .from("trades")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .is("account_id", null)

  if (range) {
    query = query.gte("trade_date", range.from).lte("trade_date", range.to)
  }

  const { count } = await query
  return count ?? 0
}

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import type { Tables } from "@/lib/database.types"
import { tradeDirectionValues, tradeOutcomeValues } from "@/lib/trades/schema"
import { isKnownSymbol } from "@/lib/trades/symbols"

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
  accountId?: string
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
  if (filters.accountId) query = query.eq("account_id", filters.accountId)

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
 * Resolves an `?account=` search param to an account id the caller actually
 * owns, or undefined for "all accounts". Checking membership (rather than
 * just UUID shape) keeps a stale bookmark or hand-edited URL from either
 * erroring the query or silently showing an empty period.
 */
export function resolveAccountId(
  param: string | undefined,
  accounts: { id: string }[]
): string | undefined {
  if (!param || param === "all") return undefined
  return accounts.some((account) => account.id === param) ? param : undefined
}

/**
 * `accountId` undefined means every account *including* trades that were
 * never assigned to one — those are only ever visible under "all".
 */
export async function listTradesForRange(
  from: string,
  to: string,
  accountId?: string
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

  if (accountId) query = query.eq("account_id", accountId)

  const { data, error } = await query.order("trade_date")
  if (error) throw error
  return data ?? []
}

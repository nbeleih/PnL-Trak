import "server-only"

import { tool } from "ai"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import type { UserContext } from "@/lib/auth/context"
import {
  computePerformance,
  type TradeForMetrics,
} from "@/lib/analytics/metrics"
import { embeddingsEnabled } from "@/lib/ai/embeddings"

/**
 * Read-only analysis tools for the AI analyst.
 *
 * Every tool re-derives the workspace from the authenticated session
 * context passed in at construction — tool inputs can never widen access.
 * All numbers come from the same analytics library as the dashboard.
 * Note text is only included when the user has opted in
 * (user_preferences.ai_include_notes).
 */

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")

const rangeSchema = z.object({
  from: dateSchema.describe("Start date, inclusive (YYYY-MM-DD)"),
  to: dateSchema.describe("End date, inclusive (YYYY-MM-DD)"),
})

type TradeRow = TradeForMetrics & {
  symbol: string
  direction: string
  currency: string
  notes: string | null
}

async function fetchTrades(
  ctx: UserContext,
  from: string,
  to: string
): Promise<TradeRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("trades")
    .select(
      "id, trade_date, net_pnl, outcome, r_multiple, followed_rules, symbol, direction, currency, notes"
    )
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .gte("trade_date", from)
    .lte("trade_date", to)
    .order("trade_date")
  if (error) throw new Error("Could not load trades.")
  return data ?? []
}

function summarize(trades: TradeRow[], from: string, to: string) {
  const perf = computePerformance(trades)
  return {
    dateRange: { from, to },
    ...perf,
    winRatePct: perf.winRate !== null ? +(perf.winRate * 100).toFixed(1) : null,
    tradeIds: trades.filter((t) => t.outcome !== "cancelled").map((t) => t.id),
  }
}

export function buildAnalystTools(ctx: UserContext) {
  const includeNotes = ctx.preferences.ai_include_notes

  const get_performance_summary = tool({
    description:
      "Deterministic performance stats (net P&L, win rate, profit factor, expectancy, streak, rule adherence) for a date range, optionally filtered by symbol, direction, or setup name. Returns supporting trade ids.",
    inputSchema: rangeSchema.extend({
      symbol: z.string().max(20).optional(),
      direction: z.enum(["long", "short"]).optional(),
      setupName: z
        .string()
        .max(80)
        .optional()
        .describe("Exact setup name, e.g. from get_setup_performance"),
    }),
    execute: async ({ from, to, symbol, direction, setupName }) => {
      let trades = await fetchTrades(ctx, from, to)
      if (symbol) {
        trades = trades.filter(
          (t) => t.symbol.toUpperCase() === symbol.toUpperCase()
        )
      }
      if (direction) trades = trades.filter((t) => t.direction === direction)
      if (setupName) {
        const supabase = await createClient()
        const { data: links } = await supabase
          .from("trade_setup_links")
          .select("trade_id, trade_setups!inner(name, workspace_id)")
          .eq("trade_setups.workspace_id", ctx.workspace.id)
          .ilike("trade_setups.name", setupName)
        const ids = new Set((links ?? []).map((l) => l.trade_id))
        trades = trades.filter((t) => ids.has(t.id))
      }
      return summarize(trades, from, to)
    },
  })

  const get_setup_performance = tool({
    description:
      "Per-setup performance for a date range: trades, net P&L, win rate, profit factor for every setup. Use to answer 'most profitable setup' style questions.",
    inputSchema: rangeSchema,
    execute: async ({ from, to }) => {
      const supabase = await createClient()
      const trades = await fetchTrades(ctx, from, to)
      const byId = new Map(trades.map((t) => [t.id, t]))
      const { data: links, error } = await supabase
        .from("trade_setup_links")
        .select("trade_id, trade_setups!inner(id, name)")
        .in("trade_id", [...byId.keys()].slice(0, 1000))
      if (error) throw new Error("Could not load setup links.")

      const yieldGroups = new Map<string, TradeRow[]>()
      for (const link of links ?? []) {
        const trade = byId.get(link.trade_id)
        const name = link.trade_setups?.name
        if (!trade || !name) continue
        const group = yieldGroups.get(name) ?? []
        group.push(trade)
        yieldGroups.set(name, group)
      }

      const untagged = trades.filter(
        (t) => !(links ?? []).some((l) => l.trade_id === t.id)
      )

      return {
        dateRange: { from, to },
        setups: [...yieldGroups.entries()]
          .map(([name, group]) => ({ setup: name, ...summarize(group, from, to) }))
          .sort((a, b) => b.netPnl - a.netPnl),
        untaggedTradeCount: untagged.length,
      }
    },
  })

  const get_performance_breakdown = tool({
    description:
      "Performance grouped by one dimension: symbol, direction, day_of_week, or outcome, over a date range.",
    inputSchema: rangeSchema.extend({
      dimension: z.enum(["symbol", "direction", "day_of_week", "outcome"]),
    }),
    execute: async ({ from, to, dimension }) => {
      const trades = await fetchTrades(ctx, from, to)
      const groups = new Map<string, TradeRow[]>()
      for (const trade of trades) {
        const key =
          dimension === "symbol"
            ? trade.symbol
            : dimension === "direction"
              ? trade.direction
              : dimension === "outcome"
                ? trade.outcome
                : new Date(`${trade.trade_date}T00:00:00Z`).toLocaleDateString(
                    "en-US",
                    { weekday: "long", timeZone: "UTC" }
                  )
        const group = groups.get(key) ?? []
        group.push(trade)
        groups.set(key, group)
      }
      return {
        dateRange: { from, to },
        dimension,
        groups: [...groups.entries()]
          .map(([key, group]) => ({ [dimension]: key, ...summarize(group, from, to) }))
          .sort((a, b) => (b.netPnl as number) - (a.netPnl as number)),
      }
    },
  })

  const compare_periods = tool({
    description:
      "Compare overall performance between two date ranges (e.g. this month vs last month, or recent 4 weeks vs prior 4 weeks).",
    inputSchema: z.object({
      periodA: rangeSchema.describe("Earlier period"),
      periodB: rangeSchema.describe("Later period"),
    }),
    execute: async ({ periodA, periodB }) => {
      const [tradesA, tradesB] = await Promise.all([
        fetchTrades(ctx, periodA.from, periodA.to),
        fetchTrades(ctx, periodB.from, periodB.to),
      ])
      return {
        periodA: summarize(tradesA, periodA.from, periodA.to),
        periodB: summarize(tradesB, periodB.from, periodB.to),
      }
    },
  })

  const search_trade_notes = tool({
    description: includeNotes
      ? "Full-text search across trade notes. Returns matching trades with note excerpts."
      : "Full-text search across trade notes. NOTE: the user has disabled sharing note text — results contain matching trade metadata only, no note content.",
    inputSchema: z.object({
      query: z.string().min(2).max(200),
      from: dateSchema.optional(),
      to: dateSchema.optional(),
      limit: z.number().int().min(1).max(25).default(10),
    }),
    execute: async ({ query, from, to, limit }) => {
      const supabase = await createClient()
      let dbQuery = supabase
        .from("trades")
        .select(
          "id, trade_date, symbol, direction, outcome, net_pnl, currency, followed_rules, notes"
        )
        .eq("workspace_id", ctx.workspace.id)
        .is("deleted_at", null)
        .textSearch("notes_fts", query, { type: "websearch", config: "english" })
        .order("trade_date", { ascending: false })
        .limit(limit)
      if (from) dbQuery = dbQuery.gte("trade_date", from)
      if (to) dbQuery = dbQuery.lte("trade_date", to)
      const { data, error } = await dbQuery
      if (error) throw new Error("Note search failed.")
      return {
        includeNotes,
        matches: (data ?? []).map((t) => ({
          id: t.id,
          trade_date: t.trade_date,
          symbol: t.symbol,
          direction: t.direction,
          outcome: t.outcome,
          net_pnl: t.net_pnl,
          followed_rules: t.followed_rules,
          notes: includeNotes ? t.notes : "[note text withheld by user setting]",
        })),
      }
    },
  })

  const get_trade_details = tool({
    description: "Full details for specific trades by id (max 10).",
    inputSchema: z.object({ tradeIds: z.array(z.uuid()).min(1).max(10) }),
    execute: async ({ tradeIds }) => {
      const supabase = await createClient()
      const { data, error } = await supabase
        .from("trades")
        .select(
          "id, trade_date, symbol, direction, outcome, net_pnl, gross_pnl, fees, currency, risk_amount, r_multiple, followed_rules, rules_violated, mistakes, emotion_before, emotion_during, confidence, notes, trade_setup_links(trade_setups(name))"
        )
        .eq("workspace_id", ctx.workspace.id)
        .is("deleted_at", null)
        .in("id", tradeIds)
      if (error) throw new Error("Could not load trades.")
      return (data ?? []).map((t) => ({
        ...t,
        notes: includeNotes ? t.notes : "[note text withheld by user setting]",
        setups: t.trade_setup_links
          .map((l) => l.trade_setups?.name)
          .filter(Boolean),
        trade_setup_links: undefined,
      }))
    },
  })

  const get_daily_journal_entries = tool({
    description:
      "Daily journal entries (plan, review, lessons, rating) for a date range, newest first.",
    inputSchema: rangeSchema.extend({
      limit: z.number().int().min(1).max(30).default(14),
    }),
    execute: async ({ from, to, limit }) => {
      const supabase = await createClient()
      const { data, error } = await supabase
        .from("daily_journals")
        .select(
          "journal_date, premarket_plan, daily_bias, market_conditions, daily_goal, eod_review, lessons_learned, emotional_state, followed_rules, daily_rating"
        )
        .eq("workspace_id", ctx.workspace.id)
        .gte("journal_date", from)
        .lte("journal_date", to)
        .order("journal_date", { ascending: false })
        .limit(limit)
      if (error) throw new Error("Could not load journals.")
      if (!includeNotes) {
        return (data ?? []).map((j) => ({
          journal_date: j.journal_date,
          followed_rules: j.followed_rules,
          daily_rating: j.daily_rating,
          text: "[journal text withheld by user setting]",
        }))
      }
      return data ?? []
    },
  })

  const search_strategy_knowledge = tool({
    description:
      "Look up the user's own definitions: setups, acronyms (e.g. FVG, LOD), rules, and strategy notes. ALWAYS use this before interpreting trader jargon — the user's definition wins over the common meaning.",
    inputSchema: z.object({ query: z.string().min(1).max(200) }),
    execute: async ({ query }) => {
      const supabase = await createClient()
      const { data: textHits } = await supabase
        .from("knowledge_entries")
        .select("id, entry_type, title, body, example_usage")
        .eq("workspace_id", ctx.workspace.id)
        .is("archived_at", null)
        .textSearch("fts", query, { type: "websearch", config: "english" })
        .limit(6)

      // Fallback for single tokens FTS misses (e.g. exact acronym titles).
      let results = textHits ?? []
      if (results.length === 0) {
        const { data: titleHits } = await supabase
          .from("knowledge_entries")
          .select("id, entry_type, title, body, example_usage")
          .eq("workspace_id", ctx.workspace.id)
          .is("archived_at", null)
          .ilike("title", `%${query}%`)
          .limit(6)
        results = titleHits ?? []
      }

      return {
        semanticSearchAvailable: embeddingsEnabled(),
        entries: results.map((e) => ({
          id: e.id,
          type: e.entry_type,
          title: e.title,
          definition: e.body,
          example: e.example_usage,
        })),
      }
    },
  })

  const identify_common_mistakes = tool({
    description:
      "Aggregates tagged mistakes and violated rules across trades in a range, split by winning vs losing trades.",
    inputSchema: rangeSchema,
    execute: async ({ from, to }) => {
      const supabase = await createClient()
      const { data, error } = await supabase
        .from("trades")
        .select("id, net_pnl, mistakes, rules_violated, followed_rules, outcome")
        .eq("workspace_id", ctx.workspace.id)
        .is("deleted_at", null)
        .gte("trade_date", from)
        .lte("trade_date", to)
      if (error) throw new Error("Could not load trades.")

      const tally = (kind: "mistakes" | "rules_violated", losing: boolean) => {
        const counts = new Map<string, number>()
        for (const t of data ?? []) {
          if (losing ? t.net_pnl >= 0 : t.net_pnl < 0) continue
          for (const item of t[kind] ?? []) {
            counts.set(item, (counts.get(item) ?? 0) + 1)
          }
        }
        return [...counts.entries()]
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
      }

      const tracked = (data ?? []).filter((t) => t.followed_rules !== null)
      return {
        dateRange: { from, to },
        sampleSize: data?.length ?? 0,
        mistakesInLosers: tally("mistakes", true),
        mistakesInWinners: tally("mistakes", false),
        rulesViolatedInLosers: tally("rules_violated", true),
        ruleAdherence: {
          tracked: tracked.length,
          followed: tracked.filter((t) => t.followed_rules).length,
          brokeRulesTradeIds: tracked
            .filter((t) => t.followed_rules === false)
            .map((t) => t.id),
        },
      }
    },
  })

  return {
    get_performance_summary,
    get_setup_performance,
    get_performance_breakdown,
    compare_periods,
    search_trade_notes,
    get_trade_details,
    get_daily_journal_entries,
    search_strategy_knowledge,
    identify_common_mistakes,
  }
}

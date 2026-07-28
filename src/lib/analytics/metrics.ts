/**
 * Deterministic trading metrics.
 *
 * These functions are the single source of truth for every statistic the
 * app shows — the dashboard, calendar summaries, and the AI analyst tools
 * all call them, so the numbers can never disagree.
 *
 * Conventions (documented in docs/ANALYTICS.md):
 * - net P&L > 0 is a win, < 0 is a loss, exactly 0 is breakeven.
 * - `open` and `cancelled` trades are excluded from performance metrics.
 * - Breakeven trades count toward trade totals but not win rate.
 */

export type TradeForMetrics = {
  id: string
  trade_date: string
  net_pnl: number
  outcome: string
  r_multiple: number | null
  followed_rules: boolean | null
}

export type PerformanceSummary = {
  /** Trades included after excluding open/cancelled. */
  sampleSize: number
  netPnl: number
  grossProfit: number
  grossLoss: number
  wins: number
  losses: number
  breakevens: number
  /** wins / (wins + losses); null when there are no decided trades. */
  winRate: number | null
  avgWin: number | null
  avgLoss: number | null
  /** grossProfit / |grossLoss|; null when undefined (no losses). */
  profitFactor: number | null
  /** Mean net P&L per closed trade. */
  expectancy: number | null
  avgR: number | null
  rSampleSize: number
  /** Positive = winning streak, negative = losing streak (most recent). */
  currentStreak: number
  ruleAdherenceRate: number | null
  ruleSampleSize: number
}

const EXCLUDED_OUTCOMES = new Set(["open", "cancelled"])

export function isClosedTrade(trade: Pick<TradeForMetrics, "outcome">): boolean {
  return !EXCLUDED_OUTCOMES.has(trade.outcome)
}

export function computePerformance(
  trades: TradeForMetrics[]
): PerformanceSummary {
  const closed = trades.filter(isClosedTrade)

  let netPnl = 0
  let grossProfit = 0
  let grossLoss = 0
  let wins = 0
  let losses = 0
  let breakevens = 0
  let rTotal = 0
  let rCount = 0
  let rulesFollowed = 0
  let rulesTracked = 0

  for (const trade of closed) {
    netPnl += trade.net_pnl
    if (trade.net_pnl > 0) {
      wins++
      grossProfit += trade.net_pnl
    } else if (trade.net_pnl < 0) {
      losses++
      grossLoss += trade.net_pnl
    } else {
      breakevens++
    }
    if (trade.r_multiple !== null && Number.isFinite(trade.r_multiple)) {
      rTotal += trade.r_multiple
      rCount++
    }
    if (trade.followed_rules !== null) {
      rulesTracked++
      if (trade.followed_rules) rulesFollowed++
    }
  }

  const decided = wins + losses

  // Streak walks backward from the most recent closed trade.
  const byDate = [...closed].sort((a, b) =>
    a.trade_date === b.trade_date ? 0 : a.trade_date < b.trade_date ? -1 : 1
  )
  let currentStreak = 0
  for (let i = byDate.length - 1; i >= 0; i--) {
    const pnl = byDate[i].net_pnl
    if (pnl === 0) continue
    const sign = pnl > 0 ? 1 : -1
    if (currentStreak === 0) currentStreak = sign
    else if (Math.sign(currentStreak) === sign) currentStreak += sign
    else break
  }

  return {
    sampleSize: closed.length,
    netPnl: round2(netPnl),
    grossProfit: round2(grossProfit),
    grossLoss: round2(grossLoss),
    wins,
    losses,
    breakevens,
    winRate: decided > 0 ? wins / decided : null,
    avgWin: wins > 0 ? round2(grossProfit / wins) : null,
    avgLoss: losses > 0 ? round2(grossLoss / losses) : null,
    profitFactor:
      grossLoss < 0 ? round4(grossProfit / Math.abs(grossLoss)) : null,
    expectancy: closed.length > 0 ? round2(netPnl / closed.length) : null,
    avgR: rCount > 0 ? round4(rTotal / rCount) : null,
    rSampleSize: rCount,
    currentStreak,
    ruleAdherenceRate: rulesTracked > 0 ? rulesFollowed / rulesTracked : null,
    ruleSampleSize: rulesTracked,
  }
}

export type DailySummary = {
  date: string
  netPnl: number
  tradeCount: number
  wins: number
  losses: number
  breakevens: number
  hasOpenTrades: boolean
}

export function computeDailySummaries(
  trades: TradeForMetrics[]
): Map<string, DailySummary> {
  const days = new Map<string, DailySummary>()
  for (const trade of trades) {
    let day = days.get(trade.trade_date)
    if (!day) {
      day = {
        date: trade.trade_date,
        netPnl: 0,
        tradeCount: 0,
        wins: 0,
        losses: 0,
        breakevens: 0,
        hasOpenTrades: false,
      }
      days.set(trade.trade_date, day)
    }
    if (trade.outcome === "open") {
      day.hasOpenTrades = true
      day.tradeCount++
      continue
    }
    if (!isClosedTrade(trade)) continue
    day.tradeCount++
    day.netPnl = round2(day.netPnl + trade.net_pnl)
    if (trade.net_pnl > 0) day.wins++
    else if (trade.net_pnl < 0) day.losses++
    else day.breakevens++
  }
  return days
}

/**
 * Normalizes a user-described P&L to the signed convention.
 * "lost 70" -> -70, "made 75" -> +75. Used by manual entry and AI import.
 */
/**
 * Narrows trades to the period actually being reported on.
 *
 * A month grid is drawn in whole weeks, so it necessarily spans a few days
 * of the previous and next month, and a query for that grid returns their
 * trades too. Those extra days belong on the grid (greyed out) but must not
 * reach the statistics, or March's win rate quietly includes late February.
 *
 * `prefix` is a `yyyy-MM` month or `yyyy` year; null means the fetched range
 * is already exactly the period (as in week view), so nothing is dropped.
 */
export function filterToPeriod<T extends { trade_date: string }>(
  trades: T[],
  prefix: string | null
): T[] {
  if (!prefix) return trades
  return trades.filter((trade) => trade.trade_date.startsWith(prefix))
}

export function normalizePnl(
  amount: number,
  kind: "profit" | "loss" | "signed"
): number {
  if (!Number.isFinite(amount)) {
    throw new Error("P&L amount must be a finite number")
  }
  const magnitude = Math.abs(amount)
  if (kind === "profit") return round2(magnitude)
  if (kind === "loss") return round2(-magnitude)
  return round2(amount)
}

/** R-multiple; only defined when risk is a positive amount. */
export function computeRMultiple(
  netPnl: number,
  riskAmount: number | null
): number | null {
  if (riskAmount === null || !Number.isFinite(riskAmount) || riskAmount <= 0) {
    return null
  }
  return round4(netPnl / riskAmount)
}

/** Flags logically conflicting outcome/P&L combinations for confirmation. */
export function outcomePnlConflict(
  outcome: string,
  netPnl: number
): string | null {
  if (outcome === "stop_loss" && netPnl > 0) {
    return "A stop-loss outcome usually has a negative P&L. Double-check the sign."
  }
  if (outcome === "take_profit" && netPnl < 0) {
    return "A take-profit outcome usually has a positive P&L. Double-check the sign."
  }
  if (outcome === "breakeven" && netPnl !== 0) {
    return "A breakeven outcome usually has zero P&L."
  }
  return null
}

// Money rounding is half-away-from-zero (so -12.345 -> -12.35), matching
// how brokers round; Math.round alone rounds negative halves toward zero.
function round2(n: number): number {
  const sign = n < 0 ? -1 : 1
  return (sign * Math.round((Math.abs(n) + Number.EPSILON) * 100)) / 100
}

function round4(n: number): number {
  const sign = n < 0 ? -1 : 1
  return (sign * Math.round((Math.abs(n) + Number.EPSILON) * 10000)) / 10000
}

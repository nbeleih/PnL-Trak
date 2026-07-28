import { describe, expect, it } from "vitest"

import {
  computeDailySummaries,
  computePerformance,
  computeRMultiple,
  filterToPeriod,
  normalizePnl,
  outcomePnlConflict,
  type TradeForMetrics,
} from "./metrics"

function trade(overrides: Partial<TradeForMetrics>): TradeForMetrics {
  return {
    id: crypto.randomUUID(),
    trade_date: "2026-07-01",
    net_pnl: 0,
    outcome: "manual_close",
    r_multiple: null,
    followed_rules: null,
    ...overrides,
  }
}

describe("normalizePnl", () => {
  it("makes losses negative regardless of entered sign", () => {
    expect(normalizePnl(70, "loss")).toBe(-70)
    expect(normalizePnl(-70, "loss")).toBe(-70)
  })

  it("makes profits positive regardless of entered sign", () => {
    expect(normalizePnl(75, "profit")).toBe(75)
    expect(normalizePnl(-75, "profit")).toBe(75)
  })

  it("keeps signed amounts as entered", () => {
    expect(normalizePnl(-12.345, "signed")).toBe(-12.35)
    expect(normalizePnl(0, "signed")).toBe(0)
  })

  it("rejects non-finite amounts", () => {
    expect(() => normalizePnl(Number.NaN, "signed")).toThrow()
    expect(() => normalizePnl(Number.POSITIVE_INFINITY, "profit")).toThrow()
  })
})

describe("computePerformance", () => {
  it("returns zeros for an empty journal", () => {
    const perf = computePerformance([])
    expect(perf.sampleSize).toBe(0)
    expect(perf.netPnl).toBe(0)
    expect(perf.winRate).toBeNull()
    expect(perf.profitFactor).toBeNull()
    expect(perf.expectancy).toBeNull()
  })

  it("computes win rate from decided trades only (breakevens excluded)", () => {
    const perf = computePerformance([
      trade({ net_pnl: 100 }),
      trade({ net_pnl: 50 }),
      trade({ net_pnl: -50 }),
      trade({ net_pnl: 0 }), // breakeven: counts in sample, not in win rate
    ])
    expect(perf.sampleSize).toBe(4)
    expect(perf.wins).toBe(2)
    expect(perf.losses).toBe(1)
    expect(perf.breakevens).toBe(1)
    expect(perf.winRate).toBeCloseTo(2 / 3)
  })

  it("excludes open and cancelled trades from all metrics", () => {
    const perf = computePerformance([
      trade({ net_pnl: 100 }),
      trade({ net_pnl: 999, outcome: "open" }),
      trade({ net_pnl: -999, outcome: "cancelled" }),
    ])
    expect(perf.sampleSize).toBe(1)
    expect(perf.netPnl).toBe(100)
  })

  it("computes profit factor as gross profit over absolute gross loss", () => {
    const perf = computePerformance([
      trade({ net_pnl: 120 }),
      trade({ net_pnl: 90 }),
      trade({ net_pnl: -100 }),
    ])
    expect(perf.grossProfit).toBe(210)
    expect(perf.grossLoss).toBe(-100)
    expect(perf.profitFactor).toBeCloseTo(2.1)
  })

  it("leaves profit factor null when there are no losses", () => {
    const perf = computePerformance([trade({ net_pnl: 100 })])
    expect(perf.profitFactor).toBeNull()
  })

  it("computes averages and expectancy", () => {
    const perf = computePerformance([
      trade({ net_pnl: 100 }),
      trade({ net_pnl: 50 }),
      trade({ net_pnl: -30 }),
    ])
    expect(perf.avgWin).toBe(75)
    expect(perf.avgLoss).toBe(-30)
    expect(perf.expectancy).toBe(40)
  })

  it("averages R only over trades that have R values", () => {
    const perf = computePerformance([
      trade({ net_pnl: 100, r_multiple: 2 }),
      trade({ net_pnl: -50, r_multiple: -1 }),
      trade({ net_pnl: 25 }),
    ])
    expect(perf.avgR).toBeCloseTo(0.5)
    expect(perf.rSampleSize).toBe(2)
  })

  it("tracks the current streak from the most recent trades", () => {
    const perf = computePerformance([
      trade({ trade_date: "2026-07-01", net_pnl: -10 }),
      trade({ trade_date: "2026-07-02", net_pnl: 20 }),
      trade({ trade_date: "2026-07-03", net_pnl: 30 }),
    ])
    expect(perf.currentStreak).toBe(2)

    const losing = computePerformance([
      trade({ trade_date: "2026-07-01", net_pnl: 10 }),
      trade({ trade_date: "2026-07-02", net_pnl: -20 }),
      trade({ trade_date: "2026-07-03", net_pnl: -30 }),
    ])
    expect(losing.currentStreak).toBe(-2)
  })

  it("skips breakevens inside a streak", () => {
    const perf = computePerformance([
      trade({ trade_date: "2026-07-01", net_pnl: 10 }),
      trade({ trade_date: "2026-07-02", net_pnl: 0 }),
      trade({ trade_date: "2026-07-03", net_pnl: 10 }),
    ])
    expect(perf.currentStreak).toBe(2)
  })

  it("computes rule adherence over tracked trades only", () => {
    const perf = computePerformance([
      trade({ net_pnl: 10, followed_rules: true }),
      trade({ net_pnl: -5, followed_rules: false }),
      trade({ net_pnl: 3, followed_rules: true }),
      trade({ net_pnl: 8 }), // untracked
    ])
    expect(perf.ruleAdherenceRate).toBeCloseTo(2 / 3)
    expect(perf.ruleSampleSize).toBe(3)
  })

  it("avoids floating point drift in money sums", () => {
    const perf = computePerformance([
      trade({ net_pnl: 0.1 }),
      trade({ net_pnl: 0.2 }),
    ])
    expect(perf.netPnl).toBe(0.3)
  })
})

describe("computeDailySummaries", () => {
  it("groups trades by date with per-day totals", () => {
    const days = computeDailySummaries([
      trade({ trade_date: "2026-07-01", net_pnl: 100 }),
      trade({ trade_date: "2026-07-01", net_pnl: -40 }),
      trade({ trade_date: "2026-07-02", net_pnl: 0 }),
    ])
    expect(days.get("2026-07-01")).toMatchObject({
      netPnl: 60,
      tradeCount: 2,
      wins: 1,
      losses: 1,
    })
    expect(days.get("2026-07-02")).toMatchObject({
      netPnl: 0,
      breakevens: 1,
    })
  })

  it("marks days with open trades without counting their P&L", () => {
    const days = computeDailySummaries([
      trade({ trade_date: "2026-07-01", net_pnl: 500, outcome: "open" }),
    ])
    const day = days.get("2026-07-01")
    expect(day?.hasOpenTrades).toBe(true)
    expect(day?.netPnl).toBe(0)
    expect(day?.tradeCount).toBe(1)
  })
})

describe("computeRMultiple", () => {
  it("computes P&L over risk", () => {
    expect(computeRMultiple(150, 50)).toBe(3)
    expect(computeRMultiple(-50, 50)).toBe(-1)
  })

  it("returns null without positive risk", () => {
    expect(computeRMultiple(100, null)).toBeNull()
    expect(computeRMultiple(100, 0)).toBeNull()
    expect(computeRMultiple(100, -10)).toBeNull()
  })
})

describe("outcomePnlConflict", () => {
  it("flags stop loss with positive P&L", () => {
    expect(outcomePnlConflict("stop_loss", 50)).toBeTruthy()
    expect(outcomePnlConflict("stop_loss", -50)).toBeNull()
  })

  it("flags take profit with negative P&L", () => {
    expect(outcomePnlConflict("take_profit", -50)).toBeTruthy()
    expect(outcomePnlConflict("take_profit", 50)).toBeNull()
  })

  it("flags non-zero breakeven", () => {
    expect(outcomePnlConflict("breakeven", 1)).toBeTruthy()
    expect(outcomePnlConflict("breakeven", 0)).toBeNull()
  })

  it("accepts manual close with any sign", () => {
    expect(outcomePnlConflict("manual_close", -10)).toBeNull()
    expect(outcomePnlConflict("manual_close", 10)).toBeNull()
  })
})

describe("filterToPeriod", () => {
  // A March grid drawn in whole weeks also covers late Feb and early Apr.
  const gridTrades = [
    { trade_date: "2026-02-23", net_pnl: 500 },
    { trade_date: "2026-03-01", net_pnl: 100 },
    { trade_date: "2026-03-31", net_pnl: 200 },
    { trade_date: "2026-04-02", net_pnl: -900 },
  ]

  it("keeps only the month being reported on", () => {
    const result = filterToPeriod(gridTrades, "2026-03")
    expect(result.map((t) => t.trade_date)).toEqual(["2026-03-01", "2026-03-31"])
  })

  it("excludes the adjacent-month trades that inflate the grid range", () => {
    const total = filterToPeriod(gridTrades, "2026-03").reduce(
      (sum, t) => sum + t.net_pnl,
      0
    )
    // 500 and -900 belong to neighbouring months.
    expect(total).toBe(300)
  })

  it("filters by year", () => {
    const result = filterToPeriod(gridTrades, "2026")
    expect(result).toHaveLength(4)
    expect(filterToPeriod(gridTrades, "2025")).toEqual([])
  })

  it("passes everything through when the range is already exact", () => {
    // Week view: the fetched range is the period, so nothing is dropped.
    expect(filterToPeriod(gridTrades, null)).toEqual(gridTrades)
  })

  it("does not match a year prefix against a partial digit", () => {
    expect(filterToPeriod([{ trade_date: "2026-03-01" }], "202")).toHaveLength(1)
    expect(filterToPeriod([{ trade_date: "2026-03-01" }], "2027")).toEqual([])
  })
})

describe("period total invariant", () => {
  /**
   * The dashboard shows ONE headline P&L, summed from computeDailySummaries.
   * The stat grid beside it is derived from computePerformance. If those two
   * ever disagreed, the page would contradict itself — so this pins the
   * invariant that lets the total be stated once.
   */
  const sumDays = (rows: TradeForMetrics[]) =>
    Math.round(
      [...computeDailySummaries(rows).values()].reduce(
        (total, day) => total + day.netPnl,
        0
      ) * 100
    ) / 100

  it("agrees with computePerformance on a mixed set", () => {
    const rows = [
      trade({ trade_date: "2026-03-01", net_pnl: 120.55, outcome: "take_profit" }),
      trade({ trade_date: "2026-03-01", net_pnl: -80.25, outcome: "stop_loss" }),
      trade({ trade_date: "2026-03-02", net_pnl: 0, outcome: "breakeven" }),
      trade({ trade_date: "2026-03-03", net_pnl: 45.1, outcome: "manual_close" }),
    ]
    expect(sumDays(rows)).toBe(computePerformance(rows).netPnl)
  })

  it("agrees when open trades carry a non-zero P&L", () => {
    // Both paths must discard the open trade's unrealised number. This is the
    // case that would otherwise make the headline total disagree with the grid.
    const rows = [
      trade({ trade_date: "2026-03-01", net_pnl: 100, outcome: "take_profit" }),
      trade({ trade_date: "2026-03-01", net_pnl: 999, outcome: "open" }),
    ]
    expect(sumDays(rows)).toBe(100)
    expect(computePerformance(rows).netPnl).toBe(100)
  })

  it("agrees when cancelled trades are present", () => {
    const rows = [
      trade({ trade_date: "2026-03-01", net_pnl: 50, outcome: "take_profit" }),
      trade({ trade_date: "2026-03-01", net_pnl: 777, outcome: "cancelled" }),
    ]
    expect(sumDays(rows)).toBe(50)
    expect(computePerformance(rows).netPnl).toBe(50)
  })

  it("agrees across many cent-level values without rounding drift", () => {
    // computeDailySummaries rounds per trade; computePerformance rounds once.
    const rows = Array.from({ length: 40 }, (_, i) =>
      trade({
        trade_date: `2026-03-${String((i % 28) + 1).padStart(2, "0")}`,
        net_pnl: i % 2 === 0 ? 33.33 : -11.11,
        outcome: i % 2 === 0 ? "take_profit" : "stop_loss",
      })
    )
    expect(sumDays(rows)).toBe(computePerformance(rows).netPnl)
  })
})

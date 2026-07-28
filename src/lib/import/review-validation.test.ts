import { describe, expect, it } from "vitest"

import {
  validateReviewRows,
  type PnlKindChoice,
  type ReviewRow,
} from "@/lib/import/review-validation"

function row(overrides: Partial<ReviewRow> = {}): ReviewRow {
  return {
    include: true,
    tradeDate: "2026-07-28",
    symbol: "NAS100",
    netPnl: "70",
    pnlKind: "profit" as PnlKindChoice,
    ...overrides,
  }
}

describe("validateReviewRows", () => {
  it("passes a fully populated set", () => {
    const result = validateReviewRows([row(), row()])
    expect(result.message).toBeNull()
    expect(result.errors).toEqual({})
  })

  it("reports every missing P&L at once, not just the first", () => {
    const result = validateReviewRows([
      row({ netPnl: "" }),
      row({ netPnl: "" }),
      row({ netPnl: "" }),
      row(),
    ])
    // The whole point: one pass names trades 1, 2 AND 3.
    expect(result.message).toBe("Trades 1, 2 and 3 need a net P&L amount.")
    expect(Object.keys(result.errors)).toEqual(["0", "1", "2"])
    expect(result.errors[0].netPnl).toBe(true)
    expect(result.errors[3]).toBeUndefined()
  })

  it("uses singular grammar for a lone trade", () => {
    const result = validateReviewRows([row(), row({ netPnl: "" })])
    expect(result.message).toBe("Trade 2 needs a net P&L amount.")
  })

  it("joins exactly two trades with 'and'", () => {
    const result = validateReviewRows([row({ netPnl: "" }), row({ netPnl: "" })])
    expect(result.message).toBe("Trades 1 and 2 need a net P&L amount.")
  })

  it("groups different problems into separate sentences", () => {
    const result = validateReviewRows([
      row({ netPnl: "" }),
      row({ symbol: "" }),
      row({ netPnl: "" }),
    ])
    expect(result.message).toBe(
      "Trade 2 needs a symbol. Trades 1 and 3 need a net P&L amount."
    )
  })

  it("flags several problems on one row independently", () => {
    const result = validateReviewRows([row({ tradeDate: "", symbol: "" })])
    expect(result.errors[0]).toEqual({ tradeDate: true, symbol: true })
    expect(result.message).toBe("Trade 1 needs a date. Trade 1 needs a symbol.")
  })

  it("ignores rows the user unticked", () => {
    const result = validateReviewRows([
      row({ include: false, netPnl: "", symbol: "", tradeDate: "" }),
      row(),
    ])
    expect(result.message).toBeNull()
    expect(result.errors).toEqual({})
  })

  it("requires a Win/Loss choice when an amount was entered", () => {
    const result = validateReviewRows([row({ netPnl: "70", pnlKind: "" })])
    expect(result.errors[0].pnlKind).toBe(true)
    expect(result.message).toBe("Trade 1 needs a Win or Loss selection.")
  })

  it("does not demand Win/Loss for a breakeven amount", () => {
    // Zero is breakeven either way, so the choice carries no meaning.
    const result = validateReviewRows([row({ netPnl: "0", pnlKind: "" })])
    expect(result.message).toBeNull()
  })

  it("reports the missing amount rather than the missing sign", () => {
    // Asking for Win/Loss on an empty box would be noise.
    const result = validateReviewRows([row({ netPnl: "", pnlKind: "" })])
    expect(result.errors[0]).toEqual({ netPnl: true })
    expect(result.message).toBe("Trade 1 needs a net P&L amount.")
  })

  it("rejects a non-numeric amount", () => {
    const result = validateReviewRows([row({ netPnl: "abc" })])
    expect(result.errors[0].netPnl).toBe(true)
  })

  it("rejects a whitespace-only amount", () => {
    // Number(" ") is 0, so a trim-less check would let this through.
    const result = validateReviewRows([row({ netPnl: "   " })])
    expect(result.errors[0].netPnl).toBe(true)
  })

  it("accepts a negative typed amount, since the toggle sets the sign", () => {
    const result = validateReviewRows([row({ netPnl: "-70", pnlKind: "loss" })])
    expect(result.message).toBeNull()
  })
})

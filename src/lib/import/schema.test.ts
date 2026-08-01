import { describe, expect, it } from "vitest"

import {
  confirmPayloadSchema,
  findDuplicates,
  makeParsedImportSchema,
} from "./schema"

// The extraction schema is now built per-user; these tests use the
// default instrument list.
const parsedImportSchema = makeParsedImportSchema([
  "NAS100",
  "US30",
  "XAUUSD",
  "XAGUSD",
  "USOIL",
])

const record = (
  tradeDate: string | null,
  symbol: string | null,
  pnlAmount: number | null
) => ({ tradeDate, symbol, pnlAmount })

describe("findDuplicates", () => {
  const existing = [
    { id: "t1", trade_date: "2026-07-10", symbol: "US30", net_pnl: 150 },
    { id: "t2", trade_date: "2026-07-11", symbol: "XAUUSD", net_pnl: -70 },
  ]

  it("flags records matching an existing trade", () => {
    const flags = findDuplicates([record("2026-07-10", "US30", 150)], existing)
    expect(flags[0]).toEqual({ kind: "existing", tradeId: "t1" })
  })

  it("matches on rounded money values", () => {
    const flags = findDuplicates(
      [record("2026-07-11", "XAUUSD", -70.0)],
      existing
    )
    expect(flags[0]).toEqual({ kind: "existing", tradeId: "t2" })
  })

  it("does not flag different date, symbol, or pnl", () => {
    const flags = findDuplicates(
      [
        record("2026-07-12", "US30", 150),
        record("2026-07-10", "NAS100", 150),
        record("2026-07-10", "US30", 151),
      ],
      existing
    )
    expect(flags).toEqual([null, null, null])
  })

  it("flags duplicates within the same import, pointing at the first", () => {
    const flags = findDuplicates(
      [
        record("2026-07-14", "USOIL", 40),
        record("2026-07-14", "USOIL", 40),
        record("2026-07-14", "USOIL", 41),
      ],
      []
    )
    expect(flags[0]).toBeNull()
    expect(flags[1]).toEqual({ kind: "within_import", recordIndex: 0 })
    expect(flags[2]).toBeNull()
  })

  it("never flags records with missing key fields", () => {
    const flags = findDuplicates(
      [
        record(null, "US30", 150),
        record("2026-07-10", null, 150),
        record("2026-07-10", "US30", null),
      ],
      existing
    )
    expect(flags).toEqual([null, null, null])
  })
})

describe("makeParsedImportSchema", () => {
  it("accepts a well-formed extraction", () => {
    const result = parsedImportSchema.safeParse({
      detectedTimezone: "America/New_York",
      records: [
        {
          sourceTextFragment: "long NAS100 +120",
          tradeDate: "2026-07-06",
          entryTime: null,
          exitTime: null,
          symbol: "NAS100",
          direction: "long",
          outcome: "take_profit",
          pnlAmount: 120,
          setupNames: ["A+ Long"],
          strategyName: null,
          notes: "clean sweep",
          tags: [],
          confidence: 0.9,
          fieldConfidence: [{ field: "outcome", confidence: 0.6 }],
          inferredFields: ["outcome"],
          warnings: [],
        },
      ],
      unresolvedQuestions: [],
      warnings: [],
    })
    expect(result.success).toBe(true)
  })

  it("rejects symbols outside the user's list and malformed dates", () => {
    const base = {
      sourceTextFragment: "x",
      tradeDate: "07/06/2026",
      entryTime: null,
      exitTime: null,
      symbol: "SPY",
      direction: null,
      outcome: null,
      pnlAmount: null,
      setupNames: [],
      strategyName: null,
      notes: null,
      tags: [],
      confidence: 0.5,
      fieldConfidence: [],
      inferredFields: [],
      warnings: [],
    }
    const result = parsedImportSchema.safeParse({
      detectedTimezone: null,
      records: [base],
      unresolvedQuestions: [],
      warnings: [],
    })
    expect(result.success).toBe(false)
  })
})

describe("confirmPayloadSchema", () => {
  const valid = {
    recordId: "5385d6aa-d5e9-4033-bc19-06756e5dab6b",
    include: true,
    tradeDate: "2026-07-10",
    symbol: "US30",
    direction: "long",
    outcome: "take_profit",
    netPnl: 150,
    setupName: "A+ Long",
    notes: "",
  }

  it("accepts a valid payload", () => {
    expect(confirmPayloadSchema.safeParse({ records: [valid] }).success).toBe(
      true
    )
  })

  it("requires at least one included record", () => {
    const result = confirmPayloadSchema.safeParse({
      records: [{ ...valid, include: false }],
    })
    expect(result.success).toBe(false)
  })

  it("rejects invalid symbols and non-finite pnl", () => {
    expect(
      confirmPayloadSchema.safeParse({
        records: [{ ...valid, symbol: "TSLA" }],
      }).success
    ).toBe(false)
    expect(
      confirmPayloadSchema.safeParse({
        records: [{ ...valid, netPnl: Number.POSITIVE_INFINITY }],
      }).success
    ).toBe(false)
  })

  describe("accountId", () => {
    const parse = (accountId: unknown) =>
      confirmPayloadSchema.safeParse({ records: [valid], accountId })

    it("accepts an account uuid", () => {
      const id = "f77d1f5a-a325-4b09-a611-34fcfda3ee8e"
      const result = parse(id)
      expect(result.success && result.data.accountId).toBe(id)
    })

    it("accepts an explicit null for a deliberately unassigned import", () => {
      const result = parse(null)
      expect(result.success && result.data.accountId).toBeNull()
    })

    it("defaults to null when omitted", () => {
      // Keeps older clients — and workspaces with no accounts — valid.
      const result = confirmPayloadSchema.safeParse({ records: [valid] })
      expect(result.success && result.data.accountId).toBeNull()
    })

    it("rejects a non-uuid, which would error the RPC", () => {
      expect(parse("unassigned").success).toBe(false)
      expect(parse("").success).toBe(false)
    })
  })
})

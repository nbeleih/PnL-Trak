import { z } from "zod"

import {
  symbolSchema,
  tradeDirectionValues,
  tradeOutcomeValues,
} from "@/lib/trades/schema"

/**
 * Natural-language import: model-facing extraction schema and pure
 * helpers (unit-tested). The model NEVER writes to the database — its
 * output is validated here, reviewed by the user, and only then saved
 * through the confirm_nl_import transaction.
 */

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()

/**
 * Built per-user rather than as a module constant: the symbol field is an
 * enum of exactly the instruments that user picked in Preferences, so the
 * model is steered to tickers they actually trade instead of the whole
 * catalog. `symbols` must be non-empty — resolveUserSymbols guarantees it.
 */
export function makeParsedRecordSchema(symbols: string[]) {
  return z.object({
    sourceTextFragment: z
      .string()
      .max(500)
      .describe("The exact snippet of the user's text this trade came from"),
    tradeDate: dateString.describe(
      "Resolved calendar date YYYY-MM-DD in the user's timezone; null if unresolvable"
    ),
    entryTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .nullable()
      .describe("HH:mm 24h, only when explicitly stated"),
    exitTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .nullable(),
    symbol: z
      .enum(symbols as [string, ...string[]])
      .nullable()
      .describe(
        "Null when the instrument is missing or not in the allowed list"
      ),
    direction: z.enum(tradeDirectionValues).nullable(),
    outcome: z.enum(tradeOutcomeValues).nullable(),
    pnlAmount: z
      .number()
      .nullable()
      .describe(
        "SIGNED net P&L: losses negative ('lost $70' -> -70), profits positive"
      ),
    setupNames: z.array(z.string().max(80)).max(5),
    strategyName: z.string().max(80).nullable(),
    notes: z.string().max(5000).nullable(),
    tags: z.array(z.string().max(40)).max(10),
    confidence: z.number().min(0).max(1),
    fieldConfidence: z
      .array(
        z.object({
          field: z.string().max(40),
          confidence: z.number().min(0).max(1),
        })
      )
      .max(15)
      .describe("Per-field confidence for fields that were not explicit"),
    inferredFields: z
      .array(z.string().max(40))
      .max(15)
      .describe("Fields you guessed rather than read directly"),
    warnings: z
      .array(z.string().max(300))
      .max(10)
      .describe(
        "Possible corrections and ambiguities, e.g. \"interpreted 'loan' as 'long'\""
      ),
  })
}

export function makeParsedImportSchema(symbols: string[]) {
  return z.object({
    detectedTimezone: z.string().max(60).nullable(),
    records: z.array(makeParsedRecordSchema(symbols)).max(20),
    unresolvedQuestions: z.array(z.string().max(300)).max(10),
    warnings: z.array(z.string().max(300)).max(10),
  })
}

export type ParsedRecord = z.infer<ReturnType<typeof makeParsedRecordSchema>>
export type ParsedImport = z.infer<ReturnType<typeof makeParsedImportSchema>>

/** What the review screen edits and the confirm action validates. */
export const confirmRecordSchema = z.object({
  recordId: z.uuid(),
  include: z.boolean(),
  tradeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Every trade needs a date"),
  // The catalog, not the user's picks: a review screen opened before the
  // user narrowed their list must still be confirmable.
  symbol: symbolSchema,
  direction: z.enum(tradeDirectionValues),
  outcome: z.enum(tradeOutcomeValues),
  netPnl: z.number().finite(),
  setupName: z.string().trim().max(80).optional().default(""),
  notes: z.string().max(10000).optional().default(""),
})

export const confirmPayloadSchema = z
  .object({
    records: z.array(confirmRecordSchema).min(1).max(50),
    /**
     * Batch-level: every trade in this import lands on this account. A dictated
     * session is one account, and per-record ids would mean validating N of
     * them inside the RPC's loop. Nullable because a workspace may have no
     * accounts, and because "No account" stays a deliberate choice.
     */
    accountId: z.uuid().nullable().optional().default(null),
  })
  .refine((payload) => payload.records.some((r) => r.include), {
    message: "Select at least one trade to save",
  })

export type ConfirmRecord = z.infer<typeof confirmRecordSchema>

/**
 * Duplicate detection (pure, unit-tested).
 * A record is flagged when an existing trade — or an earlier record in
 * the same import — has the same date, symbol, and net P&L.
 */
export type DuplicateCheckTrade = {
  id: string
  trade_date: string
  symbol: string
  net_pnl: number
}

export type DuplicateFlag =
  | { kind: "existing"; tradeId: string }
  | { kind: "within_import"; recordIndex: number }
  | null

export function findDuplicates(
  records: Pick<ParsedRecord, "tradeDate" | "symbol" | "pnlAmount">[],
  existingTrades: DuplicateCheckTrade[]
): DuplicateFlag[] {
  const existingByKey = new Map<string, string>()
  for (const trade of existingTrades) {
    existingByKey.set(
      `${trade.trade_date}|${trade.symbol}|${trade.net_pnl.toFixed(2)}`,
      trade.id
    )
  }

  const seenInImport = new Map<string, number>()
  return records.map((record, index) => {
    if (
      record.tradeDate === null ||
      record.symbol === null ||
      record.pnlAmount === null
    ) {
      return null
    }
    const key = `${record.tradeDate}|${record.symbol}|${record.pnlAmount.toFixed(2)}`

    const existingId = existingByKey.get(key)
    if (existingId) return { kind: "existing", tradeId: existingId }

    const earlierIndex = seenInImport.get(key)
    if (earlierIndex !== undefined) {
      return { kind: "within_import", recordIndex: earlierIndex }
    }
    seenInImport.set(key, index)
    return null
  })
}

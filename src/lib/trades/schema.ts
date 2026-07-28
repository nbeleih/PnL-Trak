import { z } from "zod"

import { isKnownSymbol } from "@/lib/trades/symbols"

/**
 * Any catalog instrument may be stored — deliberately wider than the user's
 * own picker list, so removing an instrument from Preferences never makes an
 * existing trade unsaveable. See src/lib/trades/symbols.ts.
 */
export const symbolSchema = z
  .string()
  .refine(isKnownSymbol, { error: "Choose a symbol" })

export const tradeDirectionValues = ["long", "short", "not_applicable"] as const
export const tradeOutcomeValues = [
  "take_profit",
  "stop_loss",
  "partial_profit",
  "breakeven",
  "manual_close",
  "open",
  "cancelled",
] as const

const optionalNumber = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
  z.number().finite().optional()
)

export const tradeFormSchema = z.object({
  tradeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid trade date"),
  symbol: symbolSchema,
  direction: z.enum(tradeDirectionValues),
  outcome: z.enum(tradeOutcomeValues),
  // The amount the user types; sign is normalized from pnlKind.
  pnlAmount: z.preprocess(
    (v) => (v === "" || v === null ? undefined : Number(v)),
    z.number({ error: "Enter the P&L amount" }).finite()
  ),
  pnlKind: z.enum(["profit", "loss", "signed"]).default("signed"),
  fees: optionalNumber,
  riskAmount: optionalNumber.refine((v) => v === undefined || v > 0, {
    message: "Risk must be a positive amount",
  }),
  entryPrice: optionalNumber,
  exitPrice: optionalNumber,
  stopPrice: optionalNumber,
  targetPrice: optionalNumber,
  positionSize: optionalNumber,
  entryTime: z.string().max(30).optional(),
  exitTime: z.string().max(30).optional(),
  accountId: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  setupName: z.string().trim().max(80).optional(),
  strategyName: z.string().trim().max(80).optional(),
  notes: z.string().max(10_000).optional(),
  followedRules: z.enum(["yes", "no", "unset"]).default("unset"),
  emotionBefore: z.string().trim().max(120).optional(),
  emotionDuring: z.string().trim().max(120).optional(),
  confidence: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(1).max(5).optional()
  ),
  // Set when the user has acknowledged an outcome/P&L conflict warning.
  confirmConflict: z.enum(["true", "false"]).default("false"),
})

export type TradeFormValues = z.infer<typeof tradeFormSchema>

/**
 * Pre-save validation for the bulk-entry review screen.
 *
 * Deliberately collects *every* problem across *every* included row in one
 * pass, rather than bailing on the first one: fixing a ten-trade import used
 * to mean ten failed save attempts, each revealing the next missing field.
 * The caller uses `errors` to outline the offending inputs and `message` to
 * name all of the affected trades at once.
 */

export const pnlKindValues = ["profit", "loss"] as const

export type PnlKind = (typeof pnlKindValues)[number]

/** `""` means the user hasn't chosen Win or Loss yet. */
export type PnlKindChoice = PnlKind | ""

export type ReviewRow = {
  include: boolean
  tradeDate: string
  symbol: string
  /** The magnitude the user typed; sign comes from `pnlKind`. */
  netPnl: string
  pnlKind: PnlKindChoice
}

/** Fields to outline in red. Absent key = that field is fine. */
export type ReviewRowErrors = {
  tradeDate?: boolean
  symbol?: boolean
  netPnl?: boolean
  pnlKind?: boolean
}

export type ReviewValidation = {
  /** Keyed by row index; rows without problems are omitted entirely. */
  errors: Record<number, ReviewRowErrors>
  /** Null when everything passes. */
  message: string | null
}

type ProblemKey = keyof ReviewRowErrors

/** Ordered to match the on-screen field order, so the message tracks the eye. */
const PROBLEM_LABELS: { key: ProblemKey; label: string }[] = [
  { key: "tradeDate", label: "a date" },
  { key: "symbol", label: "a symbol" },
  { key: "netPnl", label: "a net P&L amount" },
  { key: "pnlKind", label: "a Win or Loss selection" },
]

/** "Trade 1" / "Trades 1 and 2" / "Trades 1, 2 and 3" — with matching verb. */
function nameTrades(rowIndexes: number[]): string {
  const numbers = rowIndexes.map((index) => index + 1)
  if (numbers.length === 1) return `Trade ${numbers[0]} needs`
  const head = numbers.slice(0, -1).join(", ")
  return `Trades ${head} and ${numbers[numbers.length - 1]} need`
}

/**
 * A P&L of exactly zero is breakeven, so Win vs Loss carries no meaning and
 * we don't force the user to pick one. Any other amount requires a choice.
 */
function needsPnlKind(netPnl: string): boolean {
  const amount = Number(netPnl)
  if (netPnl.trim() === "" || Number.isNaN(amount)) return false
  return amount !== 0
}

export function validateReviewRows(rows: ReviewRow[]): ReviewValidation {
  const errors: Record<number, ReviewRowErrors> = {}
  const affected: Record<ProblemKey, number[]> = {
    tradeDate: [],
    symbol: [],
    netPnl: [],
    pnlKind: [],
  }

  rows.forEach((row, index) => {
    // Unticked rows aren't being saved, so their gaps don't block anything.
    if (!row.include) return

    const rowErrors: ReviewRowErrors = {}

    if (!row.tradeDate) {
      rowErrors.tradeDate = true
      affected.tradeDate.push(index)
    }
    if (!row.symbol) {
      rowErrors.symbol = true
      affected.symbol.push(index)
    }
    if (row.netPnl.trim() === "" || Number.isNaN(Number(row.netPnl))) {
      rowErrors.netPnl = true
      affected.netPnl.push(index)
    } else if (row.pnlKind === "" && needsPnlKind(row.netPnl)) {
      rowErrors.pnlKind = true
      affected.pnlKind.push(index)
    }

    if (Object.keys(rowErrors).length > 0) errors[index] = rowErrors
  })

  const sentences = PROBLEM_LABELS.filter(
    ({ key }) => affected[key].length > 0
  ).map(({ key, label }) => `${nameTrades(affected[key])} ${label}.`)

  return {
    errors,
    message: sentences.length > 0 ? sentences.join(" ") : null,
  }
}

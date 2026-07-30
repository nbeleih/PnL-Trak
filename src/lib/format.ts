/** Formatting helpers. All money values are plain numbers in display code;
 * persistence uses numeric columns and server-side normalization. */

export function formatMoney(
  amount: number,
  currency: string,
  locale = "en-US",
  options: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...options,
  }).format(amount)
}

/** Signed P&L, e.g. "+$120.00" / "-$70.00". */
export function formatPnl(
  amount: number,
  currency: string,
  locale = "en-US"
): string {
  const formatted = formatMoney(Math.abs(amount), currency, locale)
  if (amount > 0) return `+${formatted}`
  if (amount < 0) return `-${formatted}`
  return formatted
}

/**
 * The one calendar-date format the UI shows: MM/DD/YYYY.
 *
 * Accepts a plain date string ("2026-07-28", as trade_date/journal_date are
 * stored), a full timestamp, or a Date. Plain date strings are split by hand
 * rather than parsed, so a date-only value never shifts a day from the
 * browser's timezone. Machine-facing dates — URLs, day keys, CSV exports, AI
 * prompts — stay ISO on purpose.
 */
export function formatDate(date: string | Date): string {
  if (typeof date === "string") {
    // Date-only values carry no zone, so read the parts straight off the string;
    // timestamps go through Date so they land on the reader's own day.
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
    if (match) {
      const [, y, m, d] = match
      return `${m}/${d}/${y}`
    }
    return formatDate(new Date(date))
  }
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${m}/${d}/${date.getFullYear()}`
}

/** MM/DD as used in dense calendar cells, where the year is already implied. */
export function formatDateNoYear(date: string | Date): string {
  return formatDate(date).slice(0, 5)
}

/** A timestamp as MM/DD/YYYY HH:mm in the reader's own timezone. */
export function formatDateTime(date: string | Date): string {
  const value = typeof date === "string" ? new Date(date) : date
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(value)
  return `${formatDate(value)} ${time}`
}

export function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`
}

export function pnlToneClass(amount: number): string {
  if (amount > 0) return "text-emerald-600 dark:text-emerald-400"
  if (amount < 0) return "text-red-600 dark:text-red-400"
  return "text-muted-foreground"
}

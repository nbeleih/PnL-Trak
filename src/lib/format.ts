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

export function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`
}

export function pnlToneClass(amount: number): string {
  if (amount > 0) return "text-emerald-600 dark:text-emerald-400"
  if (amount < 0) return "text-red-600 dark:text-red-400"
  return "text-muted-foreground"
}

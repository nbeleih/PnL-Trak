/**
 * A `from` query param carries where a journey started, so the end of it can
 * send the user back where they were rather than to a generic list. Adding a
 * trade from a calendar day is the motivating case: calendar → day → new
 * trade → the saved trade, where "back" should mean the calendar the user was
 * looking at — including its view, period, and account filter — not
 * /app/trades.
 *
 * The value is user-controllable, so only in-app paths are honoured; anything
 * else falls back to the caller's default.
 */

/** Where `from` may point, and what to call it on a back button. */
const RETURN_TARGETS = [
  { prefix: "/app/dashboard", label: "Calendar" },
  { prefix: "/app/day/", label: "Day" },
  { prefix: "/app/trades/", label: "Trade" },
  { prefix: "/app/trades", label: "All trades" },
] as const

/**
 * Validates a `from` param. Returns null unless it is a relative path into a
 * known in-app destination — which rules out absolute URLs, protocol-relative
 * `//evil.com` (no `/app` prefix), and anything outside the app shell.
 */
export function safeReturnPath(from: string | undefined): string | null {
  if (!from || from.includes("\\")) return null
  const [path] = from.split("?")
  return RETURN_TARGETS.some((t) => path.startsWith(t.prefix)) ? from : null
}

/** The label for a back button pointing at `path`. */
export function returnLabel(path: string): string {
  const [bare] = path.split("?")
  return RETURN_TARGETS.find((t) => bare.startsWith(t.prefix))?.label ?? "Back"
}

/** Appends `from` to a link, so the return path survives one more hop. */
export function withReturnPath(href: string, from: string | null): string {
  if (!from) return href
  return `${href}${href.includes("?") ? "&" : "?"}from=${encodeURIComponent(from)}`
}

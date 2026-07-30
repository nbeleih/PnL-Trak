/**
 * Per-user sliding-window rate limiting for the AI routes.
 *
 * In-memory, so limits reset on cold start and don't coordinate across
 * instances — adequate for a small group on a single instance, and the same
 * tradeoff the chat route already accepted. Swap for a durable store when
 * scaling out.
 */

export type RateLimiter = {
  /** Records an attempt. True means the caller is over the limit. */
  check(userId: string): boolean
}

export type RateWindow = {
  limit: number
  windowMs: number
}

/**
 * Builds a limiter over one or more windows — a short burst window catches
 * accidents, a long one bounds a script grinding away all night. The caller
 * is limited when ANY window is full, and an attempt is only recorded when
 * every window allows it.
 */
export function createRateLimiter(...windows: RateWindow[]): RateLimiter {
  if (windows.length === 0) throw new Error("a limiter needs a window")

  const longestWindowMs = Math.max(...windows.map((w) => w.windowMs))
  const log = new Map<string, number[]>()

  return {
    check(userId: string): boolean {
      const now = Date.now()

      // Drop entries that have aged out of every window. Without this the
      // Map grows forever in a long-lived process, since users who stop
      // making requests are never otherwise removed.
      for (const [key, stamps] of log) {
        const live = stamps.filter((t) => now - t < longestWindowMs)
        if (live.length === 0) log.delete(key)
        else log.set(key, live)
      }

      const stamps = log.get(userId) ?? []
      const overLimit = windows.some(
        ({ limit, windowMs }) =>
          stamps.filter((t) => now - t < windowMs).length >= limit
      )
      if (overLimit) return true

      stamps.push(now)
      log.set(userId, stamps)
      return false
    },
  }
}

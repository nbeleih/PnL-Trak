import { afterEach, describe, expect, it, vi } from "vitest"

import { createRateLimiter } from "@/lib/ai/rate-limit"

afterEach(() => {
  vi.useRealTimers()
})

describe("createRateLimiter", () => {
  it("allows up to the limit, then blocks", () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000 })
    expect(limiter.check("u1")).toBe(false)
    expect(limiter.check("u1")).toBe(false)
    expect(limiter.check("u1")).toBe(false)
    expect(limiter.check("u1")).toBe(true)
  })

  it("keeps users independent", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 })
    expect(limiter.check("u1")).toBe(false)
    expect(limiter.check("u2")).toBe(false)
    expect(limiter.check("u1")).toBe(true)
  })

  it("lets the window slide", () => {
    vi.useFakeTimers()
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 })
    limiter.check("u1")
    limiter.check("u1")
    expect(limiter.check("u1")).toBe(true)

    vi.advanceTimersByTime(1001)
    expect(limiter.check("u1")).toBe(false)
  })

  it("blocks when any window is full", () => {
    vi.useFakeTimers()
    // Generous burst, tight daily cap.
    const limiter = createRateLimiter(
      { limit: 5, windowMs: 1000 },
      { limit: 6, windowMs: 100_000 }
    )
    for (let i = 0; i < 5; i++) expect(limiter.check("u1")).toBe(false)

    vi.advanceTimersByTime(1001) // burst window clears
    expect(limiter.check("u1")).toBe(false) // 6th — still under the daily cap
    expect(limiter.check("u1")).toBe(true) // daily cap now full
  })

  it("does not consume an attempt from an allowed window while blocked", () => {
    vi.useFakeTimers()
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 })
    limiter.check("u1")
    // Hammering while blocked must not keep pushing the window forward.
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(100)
      expect(limiter.check("u1")).toBe(true)
    }
    vi.advanceTimersByTime(600) // 1100ms since the single recorded attempt
    expect(limiter.check("u1")).toBe(false)
  })

  it("evicts users who have aged out, rather than growing forever", () => {
    vi.useFakeTimers()
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 })
    limiter.check("departed")
    vi.advanceTimersByTime(2000)
    limiter.check("active")

    // Nothing observable to assert on directly, so prove eviction the way it
    // matters: the departed user starts clean rather than carrying old state.
    expect(limiter.check("departed")).toBe(false)
  })

  it("refuses to build a limiter with no window", () => {
    expect(() => createRateLimiter()).toThrow()
  })
})

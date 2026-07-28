import { describe, expect, it } from "vitest"

import { returnLabel, safeReturnPath, withReturnPath } from "./return-path"

describe("safeReturnPath", () => {
  it("keeps an in-app path with its query intact", () => {
    expect(safeReturnPath("/app/dashboard?view=week&anchor=2026-07-27")).toBe(
      "/app/dashboard?view=week&anchor=2026-07-27"
    )
    expect(safeReturnPath("/app/day/2026-07-27")).toBe("/app/day/2026-07-27")
  })

  it("rejects anything that could leave the app", () => {
    expect(safeReturnPath(undefined)).toBeNull()
    expect(safeReturnPath("")).toBeNull()
    expect(safeReturnPath("https://evil.com")).toBeNull()
    expect(safeReturnPath("//evil.com")).toBeNull()
    expect(safeReturnPath("/login")).toBeNull()
    expect(safeReturnPath("\\/evil.com")).toBeNull()
    // A query string can't smuggle in a destination.
    expect(safeReturnPath("/evil?x=/app/dashboard")).toBeNull()
  })
})

describe("returnLabel", () => {
  it("names the destination", () => {
    expect(returnLabel("/app/dashboard?view=week")).toBe("Calendar")
    expect(returnLabel("/app/day/2026-07-27")).toBe("Day")
    expect(returnLabel("/app/trades")).toBe("All trades")
  })
})

describe("withReturnPath", () => {
  it("picks the right separator and encodes the value", () => {
    expect(withReturnPath("/app/day/2026-07-27", "/app/dashboard?view=week")).toBe(
      "/app/day/2026-07-27?from=%2Fapp%2Fdashboard%3Fview%3Dweek"
    )
    expect(withReturnPath("/app/trades/new?mode=quick", "/app/dashboard")).toBe(
      "/app/trades/new?mode=quick&from=%2Fapp%2Fdashboard"
    )
  })

  it("leaves the link alone when there is nothing to return to", () => {
    expect(withReturnPath("/app/trades/new", null)).toBe("/app/trades/new")
  })
})

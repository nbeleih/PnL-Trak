import { describe, expect, it } from "vitest"

import {
  DEFAULT_SYMBOLS,
  SYMBOL_CATALOG,
  isKnownSymbol,
  resolveUserSymbols,
  sortByCatalog,
  symbolPromptHints,
} from "./symbols"

describe("SYMBOL_CATALOG", () => {
  it("has no duplicate tickers", () => {
    const seen = new Set(SYMBOL_CATALOG.map((s) => s.symbol))
    expect(seen.size).toBe(SYMBOL_CATALOG.length)
  })

  it("contains every default", () => {
    for (const symbol of DEFAULT_SYMBOLS) {
      expect(isKnownSymbol(symbol)).toBe(true)
    }
  })

  it("keeps tickers within the column's 20-char bound", () => {
    for (const entry of SYMBOL_CATALOG) {
      expect(entry.symbol.length).toBeGreaterThan(0)
      expect(entry.symbol.length).toBeLessThanOrEqual(20)
    }
  })
})

describe("resolveUserSymbols", () => {
  it("falls back to the defaults for a fresh account", () => {
    expect(resolveUserSymbols(null)).toEqual([...DEFAULT_SYMBOLS])
    expect(resolveUserSymbols(undefined)).toEqual([...DEFAULT_SYMBOLS])
    expect(resolveUserSymbols([])).toEqual([...DEFAULT_SYMBOLS])
  })

  it("drops symbols that are no longer in the catalog", () => {
    expect(resolveUserSymbols(["EURUSD", "NOT_A_TICKER"])).toEqual(["EURUSD"])
  })

  it("falls back when every stored pick is unknown", () => {
    expect(resolveUserSymbols(["NOPE", "ALSO_NOPE"])).toEqual([
      ...DEFAULT_SYMBOLS,
    ])
  })

  it("keeps a valid selection as-is", () => {
    expect(resolveUserSymbols(["GBPUSD", "XAUUSD"])).toEqual([
      "GBPUSD",
      "XAUUSD",
    ])
  })
})

describe("sortByCatalog", () => {
  it("orders by catalog position, not alphabetically", () => {
    // EURUSD is a major and precedes the Metals group in the catalog.
    expect(sortByCatalog(["XAUUSD", "EURUSD"])).toEqual(["EURUSD", "XAUUSD"])
  })
})

describe("symbolPromptHints", () => {
  it("lists only the given symbols, with their aliases", () => {
    const hints = symbolPromptHints(["XAUUSD", "US30"])
    expect(hints).toContain("- XAUUSD (Gold / US Dollar, gold)")
    expect(hints).toContain("- US30 (Dow Jones 30, dow, dow jones, djia)")
    expect(hints).not.toContain("EURUSD")
  })
})

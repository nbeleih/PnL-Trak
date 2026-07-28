/**
 * The instrument catalog.
 *
 * Traders watch a handful of charts, not the whole market, so the symbol
 * dropdowns show only what each user picked in Preferences. This file is the
 * menu they pick *from*, and the validation boundary for everything that
 * writes a symbol: a trade may carry any catalog symbol (so a trade stays
 * editable after its instrument is dropped from the user's list), but the
 * pickers only ever offer the user's own selection.
 *
 * Adding an instrument is a one-line edit here — the column is plain text,
 * so no migration is involved.
 */

export type SymbolGroup =
  | "Forex majors"
  | "Forex crosses"
  | "Indices"
  | "Futures"
  | "Metals"
  | "Energy"
  | "Crypto"

export type CatalogSymbol = {
  symbol: string
  /** Shown beside the ticker in the picker. */
  name: string
  group: SymbolGroup
  /**
   * What a trader might call it in free-form text. Fed to the AI import
   * prompt so "gold", "the dow", or "cable" resolve to the right ticker.
   */
  aliases: string[]
}

/**
 * What a brand-new account starts with, and the fallback whenever a user's
 * selection is empty. These are the five instruments the app shipped with.
 */
export const DEFAULT_SYMBOLS = [
  "NAS100",
  "US30",
  "XAUUSD",
  "XAGUSD",
  "USOIL",
] as const

export const SYMBOL_CATALOG: CatalogSymbol[] = [
  // ---------- Forex majors ----------
  { symbol: "EURUSD", name: "Euro / US Dollar", group: "Forex majors", aliases: ["euro", "fiber"] },
  { symbol: "GBPUSD", name: "British Pound / US Dollar", group: "Forex majors", aliases: ["cable", "pound", "sterling"] },
  { symbol: "USDJPY", name: "US Dollar / Japanese Yen", group: "Forex majors", aliases: ["yen", "ninja"] },
  { symbol: "USDCHF", name: "US Dollar / Swiss Franc", group: "Forex majors", aliases: ["swissy", "franc"] },
  { symbol: "AUDUSD", name: "Australian Dollar / US Dollar", group: "Forex majors", aliases: ["aussie"] },
  { symbol: "USDCAD", name: "US Dollar / Canadian Dollar", group: "Forex majors", aliases: ["loonie"] },
  { symbol: "NZDUSD", name: "New Zealand Dollar / US Dollar", group: "Forex majors", aliases: ["kiwi"] },

  // ---------- Forex crosses ----------
  { symbol: "EURGBP", name: "Euro / British Pound", group: "Forex crosses", aliases: [] },
  { symbol: "EURJPY", name: "Euro / Japanese Yen", group: "Forex crosses", aliases: [] },
  { symbol: "GBPJPY", name: "British Pound / Japanese Yen", group: "Forex crosses", aliases: ["guppy", "beast", "dragon"] },
  { symbol: "AUDJPY", name: "Australian Dollar / Japanese Yen", group: "Forex crosses", aliases: [] },
  { symbol: "CADJPY", name: "Canadian Dollar / Japanese Yen", group: "Forex crosses", aliases: [] },
  { symbol: "CHFJPY", name: "Swiss Franc / Japanese Yen", group: "Forex crosses", aliases: [] },
  { symbol: "NZDJPY", name: "New Zealand Dollar / Japanese Yen", group: "Forex crosses", aliases: [] },
  { symbol: "EURAUD", name: "Euro / Australian Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "EURCAD", name: "Euro / Canadian Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "EURCHF", name: "Euro / Swiss Franc", group: "Forex crosses", aliases: [] },
  { symbol: "EURNZD", name: "Euro / New Zealand Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "GBPAUD", name: "British Pound / Australian Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "GBPCAD", name: "British Pound / Canadian Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "GBPCHF", name: "British Pound / Swiss Franc", group: "Forex crosses", aliases: [] },
  { symbol: "GBPNZD", name: "British Pound / New Zealand Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "AUDCAD", name: "Australian Dollar / Canadian Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "AUDCHF", name: "Australian Dollar / Swiss Franc", group: "Forex crosses", aliases: [] },
  { symbol: "AUDNZD", name: "Australian Dollar / New Zealand Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "CADCHF", name: "Canadian Dollar / Swiss Franc", group: "Forex crosses", aliases: [] },
  { symbol: "NZDCAD", name: "New Zealand Dollar / Canadian Dollar", group: "Forex crosses", aliases: [] },
  { symbol: "NZDCHF", name: "New Zealand Dollar / Swiss Franc", group: "Forex crosses", aliases: [] },

  // ---------- Indices (CFD) ----------
  { symbol: "NAS100", name: "Nasdaq 100", group: "Indices", aliases: ["nasdaq", "nas", "us100"] },
  { symbol: "US30", name: "Dow Jones 30", group: "Indices", aliases: ["dow", "dow jones", "djia"] },
  { symbol: "SPX500", name: "S&P 500", group: "Indices", aliases: ["sp500", "s&p", "spx", "us500"] },
  { symbol: "US2000", name: "Russell 2000", group: "Indices", aliases: ["russell"] },
  { symbol: "GER40", name: "DAX 40", group: "Indices", aliases: ["dax", "de40", "germany 40"] },
  { symbol: "UK100", name: "FTSE 100", group: "Indices", aliases: ["ftse", "footsie"] },
  { symbol: "FRA40", name: "CAC 40", group: "Indices", aliases: ["cac"] },
  { symbol: "EU50", name: "Euro Stoxx 50", group: "Indices", aliases: ["stoxx", "euro stoxx"] },
  { symbol: "JP225", name: "Nikkei 225", group: "Indices", aliases: ["nikkei"] },
  { symbol: "HK50", name: "Hang Seng", group: "Indices", aliases: ["hang seng", "hsi"] },
  { symbol: "AUS200", name: "ASX 200", group: "Indices", aliases: ["asx"] },

  // ---------- Futures ----------
  { symbol: "ES", name: "E-mini S&P 500", group: "Futures", aliases: ["emini", "e-mini"] },
  { symbol: "NQ", name: "E-mini Nasdaq 100", group: "Futures", aliases: [] },
  { symbol: "YM", name: "E-mini Dow", group: "Futures", aliases: [] },
  { symbol: "RTY", name: "E-mini Russell 2000", group: "Futures", aliases: [] },
  { symbol: "MES", name: "Micro E-mini S&P 500", group: "Futures", aliases: ["micro es"] },
  { symbol: "MNQ", name: "Micro E-mini Nasdaq", group: "Futures", aliases: ["micro nq"] },
  { symbol: "GC", name: "Gold futures", group: "Futures", aliases: [] },
  { symbol: "SI", name: "Silver futures", group: "Futures", aliases: [] },
  { symbol: "CL", name: "Crude Oil futures", group: "Futures", aliases: [] },
  { symbol: "NG", name: "Natural Gas futures", group: "Futures", aliases: [] },
  { symbol: "ZB", name: "30-Year T-Bond futures", group: "Futures", aliases: ["bonds"] },
  { symbol: "6E", name: "Euro FX futures", group: "Futures", aliases: [] },

  // ---------- Metals ----------
  { symbol: "XAUUSD", name: "Gold / US Dollar", group: "Metals", aliases: ["gold"] },
  { symbol: "XAGUSD", name: "Silver / US Dollar", group: "Metals", aliases: ["silver"] },
  { symbol: "XPTUSD", name: "Platinum / US Dollar", group: "Metals", aliases: ["platinum"] },
  { symbol: "XPDUSD", name: "Palladium / US Dollar", group: "Metals", aliases: ["palladium"] },
  { symbol: "XAUEUR", name: "Gold / Euro", group: "Metals", aliases: [] },
  { symbol: "COPPER", name: "Copper", group: "Metals", aliases: ["hg"] },

  // ---------- Energy ----------
  { symbol: "USOIL", name: "WTI Crude Oil", group: "Energy", aliases: ["oil", "crude", "wti"] },
  { symbol: "UKOIL", name: "Brent Crude Oil", group: "Energy", aliases: ["brent"] },
  { symbol: "NATGAS", name: "Natural Gas", group: "Energy", aliases: ["nat gas", "gas"] },

  // ---------- Crypto ----------
  { symbol: "BTCUSD", name: "Bitcoin / US Dollar", group: "Crypto", aliases: ["bitcoin", "btc"] },
  { symbol: "ETHUSD", name: "Ethereum / US Dollar", group: "Crypto", aliases: ["ethereum", "eth"] },
  { symbol: "SOLUSD", name: "Solana / US Dollar", group: "Crypto", aliases: ["solana", "sol"] },
  { symbol: "XRPUSD", name: "XRP / US Dollar", group: "Crypto", aliases: ["ripple", "xrp"] },
  { symbol: "LTCUSD", name: "Litecoin / US Dollar", group: "Crypto", aliases: ["litecoin", "ltc"] },
  { symbol: "DOGEUSD", name: "Dogecoin / US Dollar", group: "Crypto", aliases: ["doge"] },
]

/** Catalog order, so pickers and dropdowns agree without re-sorting. */
export const SYMBOL_GROUPS: SymbolGroup[] = [
  "Forex majors",
  "Forex crosses",
  "Indices",
  "Futures",
  "Metals",
  "Energy",
  "Crypto",
]

const BY_SYMBOL = new Map(SYMBOL_CATALOG.map((s) => [s.symbol, s]))

export function findSymbol(symbol: string): CatalogSymbol | undefined {
  return BY_SYMBOL.get(symbol)
}

/** Whether a symbol may be *stored*. Wider than any one user's selection. */
export function isKnownSymbol(symbol: string): boolean {
  return BY_SYMBOL.has(symbol)
}

/**
 * The symbols to offer a given user. An empty or all-unknown selection —
 * a fresh account, or one whose picks were all retired from the catalog —
 * falls back to the defaults, so the dropdown is never empty.
 */
export function resolveUserSymbols(stored: string[] | null | undefined): string[] {
  const known = (stored ?? []).filter(isKnownSymbol)
  return known.length > 0 ? known : [...DEFAULT_SYMBOLS]
}

/** Catalog order for a set of symbols, so lists read consistently. */
export function sortByCatalog(symbols: string[]): string[] {
  const order = new Map(SYMBOL_CATALOG.map((s, i) => [s.symbol, i]))
  return [...symbols].sort(
    (a, b) => (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity)
  )
}

/**
 * The "allowed symbols" block for the AI import prompt, built from the
 * user's own selection so the model never proposes an instrument they
 * would then have to correct.
 */
export function symbolPromptHints(symbols: string[]): string {
  const lines = symbols.map((symbol) => {
    const entry = findSymbol(symbol)
    if (!entry) return `- ${symbol}`
    const aliases = [entry.name, ...entry.aliases].join(", ")
    return `- ${symbol} (${aliases})`
  })
  return `Allowed symbols — use ONLY these tickers, mapping aliases to them; null if the instrument is anything else:\n${lines.join("\n")}`
}

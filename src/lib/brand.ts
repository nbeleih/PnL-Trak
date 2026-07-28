/**
 * Single source of truth for the PnL Trak mark.
 *
 * The glyph is an upward "growth" line that ends in a filled node. It is drawn
 * on a 24×24 grid and reused everywhere: the in-app <Logo> component, the
 * generated Open Graph image, and the rasterized favicons/app icons produced by
 * `scripts/generate-icons.mjs`. Keep the colors below in sync with that script.
 */

/** viewBox for the bare glyph (no surrounding tile). */
export const GLYPH_VIEWBOX = "0 0 24 24";

/** The equity-curve path — up, dip, then a strong climb to the node. */
export const GLYPH_PATH = "M3 17L8.5 11.5L12.5 15L21 7";

/** Filled node at the end of the climb. */
export const GLYPH_DOT = { cx: 21, cy: 7, r: 2.3 } as const;

export const GLYPH_STROKE_WIDTH = 2.6;

/**
 * Total length of GLYPH_PATH in user units. Three straight segments:
 *   (3,17)   → (8.5,11.5) = hypot(5.5, 5.5) =  7.778175
 *   (8.5,11.5) → (12.5,15) = hypot(4, 3.5)  =  5.315073
 *   (12.5,15) → (21,7)     = hypot(8.5, 8)  = 11.672618
 *                                     total = 24.765866
 * Rounded UP so stroke-dasharray fully covers the path at offset 0 and fully
 * clears it at ±this. Used by the loading animation to draw the curve on.
 * Recompute (see brand.test.ts) if GLYPH_PATH ever changes.
 */
export const GLYPH_LENGTH = 24.77;

/**
 * viewBox for the "app tile" lockup: the 24×24 glyph with 6 units of padding on
 * every side, giving a maskable safe zone for home-screen icons.
 */
export const TILE_VIEWBOX = "-6 -6 36 36";
export const TILE_RECT = { x: -6, y: -6, size: 36 } as const;

export const BRAND = {
  /** Green on light surfaces. */
  greenLight: "#16A34A",
  /** Green on dark surfaces (brighter so it still pops). */
  greenDark: "#35D15A",
  /** Cream app-tile background. */
  tileLight: "#F4F2EA",
  /** Near-black app-tile background. */
  tileDark: "#101114",
  /** Wordmark ink. */
  inkLight: "#131316",
  inkDark: "#F5F5F4",
} as const;

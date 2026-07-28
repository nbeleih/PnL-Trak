import { describe, expect, it } from "vitest"

import { GLYPH_LENGTH, GLYPH_PATH } from "@/lib/brand"

/**
 * GLYPH_LENGTH drives the loading animation's stroke-dasharray. If the glyph
 * path is ever redrawn and the constant isn't recomputed, the animation
 * degrades silently — the line never fully draws in, or never fully clears —
 * with no error anywhere. This recomputes it from the path itself.
 */
function pathLength(d: string): number {
  // The mark is three straight segments: "M x y L x y L x y L x y".
  const numbers = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
  expect(numbers.length % 2).toBe(0)

  let total = 0
  for (let i = 2; i < numbers.length; i += 2) {
    total += Math.hypot(
      numbers[i] - numbers[i - 2],
      numbers[i + 1] - numbers[i - 1]
    )
  }
  return total
}

describe("GLYPH_LENGTH", () => {
  it("covers the real path length", () => {
    const actual = pathLength(GLYPH_PATH)
    expect(actual).toBeCloseTo(24.765866, 5)
    // Must round UP: a dash shorter than the path leaves a visible stub at
    // the extremes of the loop, which reads as a rendering bug.
    expect(GLYPH_LENGTH).toBeGreaterThanOrEqual(actual)
  })

  it("stays tight enough that the loop still looks seamless", () => {
    // Generous slack would show as a pause at each end of the draw.
    expect(GLYPH_LENGTH - pathLength(GLYPH_PATH)).toBeLessThan(0.5)
  })

  it("assumes a polyline — no curve commands to measure", () => {
    // Math.hypot per segment is only valid while the path is straight lines.
    expect(GLYPH_PATH).not.toMatch(/[CcSsQqTtAa]/)
  })
})

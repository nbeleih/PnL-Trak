import { describe, expect, it } from "vitest"

import { chunkText } from "./chunking"

describe("chunkText", () => {
  it("returns empty for blank input", () => {
    expect(chunkText("")).toEqual([])
    expect(chunkText("   \n\n  ")).toEqual([])
  })

  it("returns a single chunk for short text", () => {
    expect(chunkText("FVG means Fair Value Gap.")).toEqual([
      "FVG means Fair Value Gap.",
    ])
  })

  it("packs paragraphs without splitting them when they fit", () => {
    const chunks = chunkText("First paragraph.\n\nSecond paragraph.", 60)
    expect(chunks).toEqual(["First paragraph.\n\nSecond paragraph."])
  })

  it("starts a new chunk when the next paragraph would overflow", () => {
    const a = "A".repeat(50)
    const b = "B".repeat(50)
    const chunks = chunkText(`${a}\n\n${b}`, 60)
    expect(chunks).toEqual([a, b])
  })

  it("splits an oversized paragraph on sentence boundaries", () => {
    const text =
      "The setup needs a sweep. Then displacement through structure. Then a reclaim entry."
    const chunks = chunkText(text, 40)
    expect(chunks.length).toBeGreaterThan(1)
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(40)
    }
    expect(chunks.join(" ").replace(/\s+/g, " ")).toContain(
      "displacement through structure"
    )
  })

  it("hard-slices a single sentence longer than the limit", () => {
    const text = "X".repeat(100)
    const chunks = chunkText(text, 40)
    expect(chunks.length).toBe(3)
    expect(chunks.every((c) => c.length <= 40)).toBe(true)
  })

  it("normalizes CRLF and trims", () => {
    expect(chunkText("  hello\r\nworld  ")).toEqual(["hello\nworld"])
  })
})

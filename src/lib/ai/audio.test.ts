import { describe, expect, it } from "vitest"

import {
  buildTranscriptionPromptSeed,
  normalizeAudioMediaType,
} from "@/lib/ai/audio"

describe("normalizeAudioMediaType", () => {
  it("strips codec parameters", () => {
    // The whole reason this function exists: an unstripped value becomes the
    // upload filename "audio.webm;codecs=opus" and OpenAI rejects it.
    expect(normalizeAudioMediaType("audio/webm;codecs=opus")).toBe("audio/webm")
    expect(normalizeAudioMediaType("audio/mp4;codecs=mp4a.40.2")).toBe(
      "audio/mp4"
    )
    expect(normalizeAudioMediaType("audio/ogg; codecs=opus")).toBe("audio/ogg")
  })

  it("normalizes case and surrounding whitespace", () => {
    expect(normalizeAudioMediaType("AUDIO/WEBM")).toBe("audio/webm")
    expect(normalizeAudioMediaType("  audio/mp4  ")).toBe("audio/mp4")
    expect(normalizeAudioMediaType("Audio/MP4 ;codecs=x")).toBe("audio/mp4")
  })

  it("accepts every container MediaRecorder can produce", () => {
    for (const type of [
      "audio/webm",
      "audio/ogg",
      "audio/mp4",
      "audio/x-m4a",
      "audio/wav",
      "audio/x-wav",
      "audio/mpeg",
    ]) {
      expect(normalizeAudioMediaType(type)).toBe(type)
    }
  })

  it("rejects anything that isn't accepted audio", () => {
    expect(normalizeAudioMediaType("video/webm")).toBeNull()
    expect(normalizeAudioMediaType("video/mp4")).toBeNull()
    expect(normalizeAudioMediaType("application/octet-stream")).toBeNull()
    expect(normalizeAudioMediaType("text/plain")).toBeNull()
    expect(normalizeAudioMediaType("audio/flac")).toBeNull()
  })

  it("treats missing types as unusable rather than guessing", () => {
    expect(normalizeAudioMediaType("")).toBeNull()
    expect(normalizeAudioMediaType(null)).toBeNull()
    expect(normalizeAudioMediaType(undefined)).toBeNull()
  })
})

describe("buildTranscriptionPromptSeed", () => {
  it("lists the user's symbols and the jargon tail", () => {
    const seed = buildTranscriptionPromptSeed(["NAS100", "XAUUSD"], [])
    expect(seed).toBe(
      "Trading journal dictation. Expect: NAS100, XAUUSD, long, short, stop loss, take profit, breakeven, pips, R multiple."
    )
  })

  it("includes setup names when there is room", () => {
    const seed = buildTranscriptionPromptSeed(["US30"], ["London reclaim"])
    expect(seed).toContain("US30")
    expect(seed).toContain("London reclaim")
  })

  it("stays inside the token budget with a maximal catalog and setup list", () => {
    const symbols = Array.from({ length: 60 }, (_, i) => `SYMBOL${i}`)
    const setups = Array.from(
      { length: 30 },
      (_, i) => `A deliberately long setup name number ${i}`
    )
    const seed = buildTranscriptionPromptSeed(symbols, setups)
    expect(seed.length).toBeLessThanOrEqual(400)
  })

  it("spends the budget on symbols before setups", () => {
    // Symbols are the closed vocabulary the extraction schema validates
    // against, so they must not be crowded out by setup names.
    const symbols = Array.from({ length: 20 }, (_, i) => `TICKER${i}`)
    const setups = Array.from({ length: 40 }, (_, i) => `Setup name ${i}`)
    const seed = buildTranscriptionPromptSeed(symbols, setups)
    for (const symbol of symbols) expect(seed).toContain(symbol)
    expect(seed).toContain("long")
    expect(seed.length).toBeLessThanOrEqual(400)
  })

  it("skips oversized terms without shutting out the shorter ones behind them", () => {
    const seed = buildTranscriptionPromptSeed(
      ["NAS100"],
      ["x".repeat(500), "Asia sweep"]
    )
    expect(seed).not.toContain("xxxx")
    expect(seed).toContain("Asia sweep")
  })

  it("produces a well-formed string with nothing to say", () => {
    const seed = buildTranscriptionPromptSeed([], [])
    expect(seed).toBe(
      "Trading journal dictation. Expect: long, short, stop loss, take profit, breakeven, pips, R multiple."
    )
  })

  it("ignores blank entries", () => {
    const seed = buildTranscriptionPromptSeed(["", "  "], ["", "Asia sweep"])
    expect(seed).toContain("Asia sweep")
    expect(seed).not.toContain(", ,")
  })
})

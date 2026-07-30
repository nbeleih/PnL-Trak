import { describe, expect, it } from "vitest"

import { MAX_SOURCE_TEXT, mergeTranscript } from "@/lib/import/transcript"

describe("mergeTranscript", () => {
  it("uses the transcript as-is when the textarea is empty", () => {
    expect(mergeTranscript("", "Long NAS100 for +120")).toEqual({
      text: "Long NAS100 for +120",
      truncated: false,
    })
  })

  it("appends a second recording instead of replacing the first", () => {
    expect(mergeTranscript("First trade", "Second trade").text).toBe(
      "First trade\n\nSecond trade"
    )
  })

  it("joins with exactly one blank line however the existing text ends", () => {
    expect(mergeTranscript("First trade\n\n\n", "Second").text).toBe(
      "First trade\n\nSecond"
    )
    expect(mergeTranscript("First trade   ", "Second").text).toBe(
      "First trade\n\nSecond"
    )
  })

  it("trims the incoming transcript", () => {
    expect(mergeTranscript("", "  padded  ").text).toBe("padded")
  })

  it("is a no-op for an empty or whitespace-only transcript", () => {
    expect(mergeTranscript("Keep me", "")).toEqual({
      text: "Keep me",
      truncated: false,
    })
    expect(mergeTranscript("Keep me", "   \n ")).toEqual({
      text: "Keep me",
      truncated: false,
    })
  })

  it("preserves leading whitespace in the existing text", () => {
    // Only the join point is normalized — the user's own formatting stands.
    expect(mergeTranscript("  indented", "next").text).toBe("  indented\n\nnext")
  })

  it("clamps at the cap and flags the truncation", () => {
    const existing = "a".repeat(MAX_SOURCE_TEXT - 2)
    const result = mergeTranscript(existing, "bbbbb")
    expect(result.truncated).toBe(true)
    expect(result.text).toHaveLength(MAX_SOURCE_TEXT)
  })

  it("does not flag truncation when the result lands exactly on the cap", () => {
    const result = mergeTranscript("a".repeat(MAX_SOURCE_TEXT - 3), "b")
    expect(result.text).toHaveLength(MAX_SOURCE_TEXT)
    expect(result.truncated).toBe(false)
  })

  it("honours a custom cap", () => {
    expect(mergeTranscript("abc", "defgh", 5)).toEqual({
      text: "abc\n\n",
      truncated: true,
    })
  })
})

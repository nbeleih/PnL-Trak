/**
 * Folding a dictated transcript into whatever is already in the bulk-entry
 * textarea.
 */

/** Matches the zod cap in parseImport and the textarea's maxLength. */
export const MAX_SOURCE_TEXT = 8000

export type TranscriptMerge = {
  text: string
  /** True when the cap cut the transcript short, so the UI can say so. */
  truncated: boolean
}

/**
 * Appends rather than replaces: a second recording is almost always
 * additive ("oh — I forgot Friday"), and replacing would destroy the first
 * dictation along with any edits made to it.
 *
 * Clamping happens here because a textarea's maxLength constrains typing and
 * pasting only — a programmatic write sails straight past it, and the
 * overflow would only surface as a server-side validation error *after* the
 * user already paid for the transcription.
 */
export function mergeTranscript(
  existing: string,
  transcript: string,
  max = MAX_SOURCE_TEXT
): TranscriptMerge {
  const addition = transcript.trim()
  if (!addition) return { text: existing, truncated: false }

  const base = existing.trimEnd()
  const joined = base ? `${base}\n\n${addition}` : addition

  return joined.length <= max
    ? { text: joined, truncated: false }
    : { text: joined.slice(0, max), truncated: true }
}

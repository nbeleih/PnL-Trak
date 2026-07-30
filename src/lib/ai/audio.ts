/**
 * Shared rules for voice capture.
 *
 * Imported by BOTH the recorder (client) and the transcribe route (server),
 * so the caps have exactly one definition and the client can never talk the
 * server into accepting something it shouldn't.
 */

/**
 * Long enough to talk through a full trading day, short enough that the
 * upload stays small and the round trip fits inside a serverless timeout.
 */
export const MAX_RECORDING_SECONDS = 180

/**
 * 3 minutes at 48 kbps is ~1.08 MB; 4 MB leaves room for a chatty container
 * while staying under Lambda's payload ceiling and well under the 10 MB at
 * which Next silently truncates proxied bodies. The server re-checks this —
 * a truncated body then fails the cap instead of being transcribed as a
 * corrupt half-recording.
 */
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024

/**
 * What MediaRecorder actually emits across browsers, intersected with what
 * OpenAI's /audio/transcriptions accepts. Not a general audio allowlist.
 */
const ALLOWED_MEDIA_TYPES = new Set([
  "audio/webm", // Chrome, Edge, Firefox, Android
  "audio/ogg", // older Firefox
  "audio/mp4", // Safari / iOS — its only option
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
])

/**
 * Blob.type carries codec parameters ("audio/webm;codecs=opus"). The OpenAI
 * provider builds the upload filename by taking the media subtype verbatim,
 * so an unstripped value becomes "audio.webm;codecs=opus" and is rejected.
 * Strip parameters, normalize case, and allowlist.
 *
 * Returns null when the type is missing or not something we accept.
 */
export function normalizeAudioMediaType(
  raw: string | null | undefined
): string | null {
  if (!raw) return null
  const base = raw.split(";")[0].trim().toLowerCase()
  return ALLOWED_MEDIA_TYPES.has(base) ? base : null
}

/**
 * Terms every trader uses regardless of what they trade. Short, and the
 * words most likely to be mangled into something the extractor can't read
 * ("stopped out" -> "stop doubt").
 */
const TRADING_JARGON = [
  "long",
  "short",
  "stop loss",
  "take profit",
  "breakeven",
  "pips",
  "R multiple",
]

const SEED_HEAD = "Trading journal dictation. Expect: "

/**
 * Steers the recognizer toward the user's own vocabulary, so "nazdaq one
 * hundred" comes back as NAS100 rather than something the extraction step
 * has to throw away.
 *
 * OpenAI caps the transcription prompt at 224 tokens. Tickers tokenize
 * badly (XAUUSD is ~4 tokens for 6 characters), so budget in characters at
 * a pessimistic ~2 chars/token. Overrunning degrades silently rather than
 * erroring, but staying inside the budget keeps whisper-1 a drop-in swap.
 *
 * Priority when the budget is tight: symbols first (they're the closed
 * vocabulary the extraction schema validates against), then the jargon tail
 * (short, high value), then setup names (many, long, lowest marginal gain).
 */
export function buildTranscriptionPromptSeed(
  symbols: string[],
  setups: string[],
  maxChars = 400
): string {
  const terms: string[] = []
  let used = SEED_HEAD.length + 1 // the trailing "."

  for (const group of [symbols, TRADING_JARGON, setups]) {
    for (const term of group) {
      const trimmed = term.trim()
      if (!trimmed) continue
      const cost = trimmed.length + (terms.length > 0 ? 2 : 0) // ", "
      // Skip rather than break: a long setup name shouldn't shut out the
      // short ones behind it.
      if (used + cost > maxChars) continue
      terms.push(trimmed)
      used += cost
    }
  }

  return `${SEED_HEAD}${terms.join(", ")}.`
}

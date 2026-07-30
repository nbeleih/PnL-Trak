/** Provider metadata safe for both server and client bundles. */

export type AiProviderName = "openai" | "anthropic"

export const PROVIDER_LABELS: Record<AiProviderName, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
}

// Curated, editable model lists. Users can also type a custom model id.
export const CHAT_MODELS: Record<AiProviderName, string[]> = {
  openai: ["gpt-5.1", "gpt-5.1-mini"],
  anthropic: ["claude-sonnet-5", "claude-opus-4-8", "claude-haiku-4-5-20251001"],
}

export const DEFAULT_CHAT_MODEL: Record<AiProviderName, string> = {
  openai: "gpt-5.1",
  anthropic: "claude-sonnet-5",
}

/**
 * Speech-to-text is OpenAI-only, and deliberately not a
 * Record<AiProviderName, string> like the chat models above: Anthropic ships
 * no transcription API at all, and its prompt converter throws on any audio
 * media type. Encoding "there is no Anthropic option" in the type is the
 * point — a voice feature must never resolve to an Anthropic connection.
 */
export const TRANSCRIPTION_PROVIDER: AiProviderName = "openai"

/**
 * Cheapest accurate tier. The SDK maps it to response_format "json", so it
 * returns no segments or duration — we only ever read `.text`, so that
 * costs us nothing.
 */
export const DEFAULT_TRANSCRIPTION_MODEL = "gpt-4o-mini-transcribe"

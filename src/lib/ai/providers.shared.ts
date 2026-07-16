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

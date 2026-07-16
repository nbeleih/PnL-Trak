import "server-only"

import type { AiProviderName } from "@/lib/ai/providers.shared"

/**
 * Live model discovery: asks the provider which models THIS key can use,
 * so the UI never offers (and the server never accepts) a model id that
 * doesn't exist for the account.
 */

export type ModelOption = { id: string; label: string }

// OpenAI's list mixes chat models with embeddings/audio/image/etc.
const OPENAI_CHAT_RE = /^(gpt-|o\d)/
const OPENAI_EXCLUDE_RE =
  /(embed|tts|whisper|audio|realtime|image|dall-e|transcribe|moderation|search|instruct|codex)/

export async function fetchAvailableModels(
  provider: AiProviderName,
  apiKey: string
): Promise<ModelOption[]> {
  const signal = AbortSignal.timeout(8000)

  if (provider === "anthropic") {
    const response = await fetch("https://api.anthropic.com/v1/models?limit=50", {
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal,
    })
    if (!response.ok) {
      throw new Error(`Anthropic responded ${response.status}`)
    }
    const body = (await response.json()) as {
      data?: { id: string; display_name?: string }[]
    }
    return (body.data ?? []).map((m) => ({
      id: m.id,
      label: m.display_name ? `${m.display_name} (${m.id})` : m.id,
    }))
  }

  const response = await fetch("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal,
  })
  if (!response.ok) {
    throw new Error(`OpenAI responded ${response.status}`)
  }
  const body = (await response.json()) as {
    data?: { id: string; created?: number }[]
  }
  return (body.data ?? [])
    .filter((m) => OPENAI_CHAT_RE.test(m.id) && !OPENAI_EXCLUDE_RE.test(m.id))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .map((m) => ({ id: m.id, label: m.id }))
}

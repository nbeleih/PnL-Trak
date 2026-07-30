import "server-only"

import { createAnthropic } from "@ai-sdk/anthropic"
import { createOpenAI } from "@ai-sdk/openai"
import type { TranscriptionModelV4 } from "@ai-sdk/provider"
import type { LanguageModel } from "ai"

import { createClient } from "@/lib/supabase/server"
import { decryptSecret } from "@/lib/ai/crypto"
import type { UserContext } from "@/lib/auth/context"

/**
 * Provider abstraction: business logic asks for "the user's chat model"
 * and never touches OpenAI/Anthropic SDKs directly.
 *
 * Key resolution order:
 *   1. The user's own connection (Settings > Integrations), decrypted
 *      server-side.
 *   2. Application-managed env keys (dev / hosted fallback).
 */

import {
  DEFAULT_CHAT_MODEL,
  DEFAULT_TRANSCRIPTION_MODEL,
  TRANSCRIPTION_PROVIDER,
  type AiProviderName,
} from "@/lib/ai/providers.shared"

export {
  CHAT_MODELS,
  DEFAULT_CHAT_MODEL,
  DEFAULT_TRANSCRIPTION_MODEL,
  PROVIDER_LABELS,
  TRANSCRIPTION_PROVIDER,
  type AiProviderName,
} from "@/lib/ai/providers.shared"

export type ResolvedChatModel = {
  provider: AiProviderName
  modelId: string
  model: LanguageModel
  /** "connection" = user's BYO key, "env" = application-managed. */
  source: "connection" | "env"
}

function instantiate(
  provider: AiProviderName,
  apiKey: string,
  modelId: string
): LanguageModel {
  if (provider === "openai") {
    return createOpenAI({ apiKey })(modelId)
  }
  return createAnthropic({ apiKey })(modelId)
}

export function envKeyFor(provider: AiProviderName): string | undefined {
  return provider === "openai"
    ? process.env.OPENAI_API_KEY
    : process.env.ANTHROPIC_API_KEY
}

/**
 * Resolves the model for the current user, or null when neither a
 * connection nor an env key exists. Never returns key material.
 * feature "import" prefers a connection's dedicated import_model when
 * one is configured, falling back to the chat model.
 */
export async function resolveChatModel(
  ctx: UserContext,
  feature: "chat" | "import" = "chat"
): Promise<ResolvedChatModel | null> {
  const supabase = await createClient()

  // RLS scopes connections to created_by = the current user.
  const { data: connections } = await supabase
    .from("ai_provider_connections")
    .select("provider, encrypted_key, chat_model, import_model, is_default")
    .eq("workspace_id", ctx.workspace.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })

  for (const connection of connections ?? []) {
    if (!connection.encrypted_key) continue
    try {
      const apiKey = decryptSecret(connection.encrypted_key)
      const provider = connection.provider as AiProviderName
      const modelId =
        (feature === "import" ? connection.import_model : null) ||
        connection.chat_model ||
        DEFAULT_CHAT_MODEL[provider]
      return {
        provider,
        modelId,
        model: instantiate(provider, apiKey, modelId),
        source: "connection",
      }
    } catch {
      // Undecryptable (rotated APP_ENCRYPTION_KEY?) — try the next option.
      continue
    }
  }

  for (const provider of ["anthropic", "openai"] as const) {
    const apiKey = envKeyFor(provider)
    if (apiKey) {
      const modelId = DEFAULT_CHAT_MODEL[provider]
      return {
        provider,
        modelId,
        model: instantiate(provider, apiKey, modelId),
        source: "env",
      }
    }
  }

  return null
}

export type ResolvedTranscriptionModel = {
  provider: AiProviderName
  modelId: string
  model: TranscriptionModelV4
  source: "connection" | "env"
}

function instantiateTranscription(apiKey: string): TranscriptionModelV4 {
  return createOpenAI({ apiKey }).transcription(DEFAULT_TRANSCRIPTION_MODEL)
}

/**
 * The speech-to-text sibling of resolveChatModel.
 *
 * Filtered to OpenAI on purpose: resolveChatModel will happily hand back
 * Anthropic, whose provider object has no .transcription() at all — and a
 * LanguageModel isn't assignable to a TranscriptionModel anyway.
 */
export async function resolveTranscriptionModel(
  ctx: UserContext
): Promise<ResolvedTranscriptionModel | null> {
  const supabase = await createClient()

  const { data: connections } = await supabase
    .from("ai_provider_connections")
    .select("provider, encrypted_key, is_default")
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", TRANSCRIPTION_PROVIDER)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })

  for (const connection of connections ?? []) {
    if (!connection.encrypted_key) continue
    try {
      const apiKey = decryptSecret(connection.encrypted_key)
      return {
        provider: TRANSCRIPTION_PROVIDER,
        modelId: DEFAULT_TRANSCRIPTION_MODEL,
        model: instantiateTranscription(apiKey),
        source: "connection",
      }
    } catch {
      // Undecryptable (rotated APP_ENCRYPTION_KEY?) — try the next option.
      continue
    }
  }

  const apiKey = envKeyFor(TRANSCRIPTION_PROVIDER)
  if (apiKey) {
    return {
      provider: TRANSCRIPTION_PROVIDER,
      modelId: DEFAULT_TRANSCRIPTION_MODEL,
      model: instantiateTranscription(apiKey),
      source: "env",
    }
  }

  return null
}

/**
 * "Can this user dictate?" — for deciding whether the import page offers
 * voice at all. Existence only: no decryption, no model instantiation.
 *
 * A key that exists but no longer decrypts therefore still shows the
 * button, and fails with a clear message when they press it. That's the
 * better failure: a silently missing button is undiagnosable.
 */
export async function hasTranscriptionProvider(
  ctx: UserContext
): Promise<boolean> {
  if (envKeyFor(TRANSCRIPTION_PROVIDER)) return true

  const supabase = await createClient()
  const { count } = await supabase
    .from("ai_provider_connections")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", TRANSCRIPTION_PROVIDER)
    // encrypted_key is `not null default ''`, so empty string — not null —
    // is the "no key yet" sentinel. `.is(..., null)` would match nothing.
    .neq("encrypted_key", "")

  return (count ?? 0) > 0
}

/**
 * Runs speech-to-text and returns the transcript.
 *
 * Calls the provider model directly rather than going through the AI SDK's
 * `transcribe()`, because that facade takes no media type — it sniffs the
 * container from the bytes, and its audio/mp4 signature expects "ftyp" at
 * offset 0 while real ISO-BMFF puts it at offset 4. Detection therefore
 * fails for iOS Safari's audio/mp4 and falls back to "audio/wav", so every
 * iPhone recording would reach OpenAI mislabelled. We already know the true
 * media type from the upload; pass it.
 *
 * No retry, deliberately: the audio is already buffered, a retry eats the
 * serverless compute budget, and the client keeps the recording so "Try
 * again" is one tap and reuses it.
 */
export async function transcribeAudio({
  model,
  audio,
  mediaType,
  promptSeed,
  abortSignal,
}: {
  model: TranscriptionModelV4
  audio: Uint8Array
  mediaType: string
  promptSeed?: string
  abortSignal?: AbortSignal
}): Promise<string> {
  const { text } = await model.doGenerate({
    audio,
    mediaType,
    abortSignal,
    providerOptions: {
      openai: {
        temperature: 0,
        ...(promptSeed ? { prompt: promptSeed } : {}),
      },
    },
  })
  return text.trim()
}

/** Builds a model from an explicit key — used by "Test connection". */
export function buildModelForTest(
  provider: AiProviderName,
  apiKey: string,
  modelId?: string
): LanguageModel {
  return instantiate(provider, apiKey, modelId ?? DEFAULT_CHAT_MODEL[provider])
}

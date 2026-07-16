import "server-only"

import { createAnthropic } from "@ai-sdk/anthropic"
import { createOpenAI } from "@ai-sdk/openai"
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
  type AiProviderName,
} from "@/lib/ai/providers.shared"

export {
  CHAT_MODELS,
  DEFAULT_CHAT_MODEL,
  PROVIDER_LABELS,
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

/** Builds a model from an explicit key — used by "Test connection". */
export function buildModelForTest(
  provider: AiProviderName,
  apiKey: string,
  modelId?: string
): LanguageModel {
  return instantiate(provider, apiKey, modelId ?? DEFAULT_CHAT_MODEL[provider])
}

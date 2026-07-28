"use server"

import { revalidatePath } from "next/cache"
import { generateText } from "ai"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import { decryptSecret, encryptSecret, maskKey } from "@/lib/ai/crypto"
import { describeProviderError } from "@/lib/ai/errors"
import { fetchAvailableModels, type ModelOption } from "@/lib/ai/models"
import {
  buildModelForTest,
  DEFAULT_CHAT_MODEL,
  type AiProviderName,
} from "@/lib/ai/providers"

export type IntegrationActionState = { error: string | null; ok?: string }

const providerSchema = z.enum(["openai", "anthropic"])

async function audit(action: string, detail: Record<string, unknown>) {
  const supabase = await createClient()
  // Best-effort: auditing must never block the user action itself.
  await supabase
    .rpc("log_audit_event", {
      p_action: action,
      p_entity_type: "ai_provider_connection",
      p_detail: detail as never,
    })
    .then(({ error }) => {
      if (error) console.error("audit log failed", error.message)
    })
}

export async function saveProviderKey(
  _prev: IntegrationActionState,
  formData: FormData
): Promise<IntegrationActionState> {
  const parsed = z
    .object({
      provider: providerSchema,
      apiKey: z
        .string()
        .trim()
        .min(20, "That doesn't look like a valid API key")
        .max(400),
    })
    .safeParse({
      provider: formData.get("provider"),
      apiKey: formData.get("apiKey"),
    })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  // Validate the key against the provider by listing its models. This
  // both verifies the key and gives us a real model to select.
  let models: ModelOption[]
  try {
    models = await fetchAvailableModels(parsed.data.provider, parsed.data.apiKey)
  } catch {
    return {
      error:
        "The provider rejected this key (could not list models). Double-check it and try again.",
    }
  }
  if (models.length === 0) {
    return { error: "This key has no usable chat models." }
  }

  const preferred = DEFAULT_CHAT_MODEL[parsed.data.provider]
  const chatModel = models.some((m) => m.id === preferred)
    ? preferred
    : models[0].id

  let encrypted: string
  try {
    encrypted = encryptSecret(parsed.data.apiKey)
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Encryption is not configured.",
    }
  }

  const { error } = await supabase.from("ai_provider_connections").upsert(
    {
      workspace_id: ctx.workspace.id,
      created_by: ctx.userId,
      provider: parsed.data.provider,
      encrypted_key: encrypted,
      key_hint: maskKey(parsed.data.apiKey),
      chat_model: chatModel,
      last_verified_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id,provider" }
  )
  if (error) return { error: "Could not save the key. Please try again." }

  await audit("ai_provider.key_saved", { provider: parsed.data.provider })
  revalidatePath("/app/settings/integrations")
  return { error: null, ok: `Key verified and saved — using ${chatModel}.` }
}

export async function setChatModel(
  provider: string,
  modelId: string
): Promise<IntegrationActionState> {
  const parsed = z
    .object({ provider: providerSchema, modelId: z.string().trim().min(1).max(120) })
    .safeParse({ provider, modelId })
  if (!parsed.success) return { error: "Unknown model." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data: connection } = await supabase
    .from("ai_provider_connections")
    .select("id, encrypted_key")
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", parsed.data.provider)
    .maybeSingle()
  if (!connection?.encrypted_key) {
    return { error: "No key saved for this provider yet." }
  }

  // Re-validate against the live list so a stale/forged id can't land.
  let apiKey: string
  try {
    apiKey = decryptSecret(connection.encrypted_key)
  } catch {
    return { error: "Stored key could not be decrypted — please re-enter it." }
  }
  try {
    const models = await fetchAvailableModels(
      parsed.data.provider as AiProviderName,
      apiKey
    )
    if (!models.some((m) => m.id === parsed.data.modelId)) {
      return { error: "That model isn't available on this key." }
    }
  } catch {
    return { error: "Could not verify the model with the provider." }
  }

  const { error } = await supabase
    .from("ai_provider_connections")
    .update({ chat_model: parsed.data.modelId })
    .eq("id", connection.id)
  if (error) return { error: "Could not update the model." }

  revalidatePath("/app/settings/integrations")
  return { error: null, ok: `Chat model set to ${parsed.data.modelId}.` }
}

/** Server-side helper for the settings page: models this connection can use. */
export async function listConnectionModels(
  provider: AiProviderName
): Promise<ModelOption[] | null> {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data: connection } = await supabase
    .from("ai_provider_connections")
    .select("encrypted_key")
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", provider)
    .maybeSingle()
  if (!connection?.encrypted_key) return null

  try {
    const apiKey = decryptSecret(connection.encrypted_key)
    return await fetchAvailableModels(provider, apiKey)
  } catch {
    return null
  }
}

export async function deleteProviderConnection(
  provider: string
): Promise<IntegrationActionState> {
  const parsed = providerSchema.safeParse(provider)
  if (!parsed.success) return { error: "Unknown provider." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase
    .from("ai_provider_connections")
    .delete()
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", parsed.data)
  if (error) return { error: "Could not remove the integration." }

  await audit("ai_provider.key_deleted", { provider: parsed.data })
  revalidatePath("/app/settings/integrations")
  return { error: null, ok: "Integration removed." }
}

export async function testProviderConnection(
  provider: string
): Promise<IntegrationActionState> {
  const parsed = providerSchema.safeParse(provider)
  if (!parsed.success) return { error: "Unknown provider." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data: connection } = await supabase
    .from("ai_provider_connections")
    .select("id, encrypted_key, chat_model")
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", parsed.data)
    .maybeSingle()
  if (!connection?.encrypted_key) {
    return { error: "No key saved for this provider yet." }
  }

  let apiKey: string
  try {
    apiKey = decryptSecret(connection.encrypted_key)
  } catch {
    return { error: "Stored key could not be decrypted — please re-enter it." }
  }

  try {
    const model = buildModelForTest(
      parsed.data as AiProviderName,
      apiKey,
      connection.chat_model ?? undefined
    )
    await generateText({
      model,
      prompt: "Reply with the single word: ok",
      // OpenAI rejects max_output_tokens below 16. Reasoning models also spend
      // output tokens on internal reasoning before any text, so leave headroom
      // rather than sitting on the floor — we only check that the call succeeds.
      maxOutputTokens: 64,
      // A connection test should fail fast. The failures users actually hit
      // here (no credit, bad key, wrong model) never succeed on retry, and
      // retrying just makes the button hang before showing the same message.
      maxRetries: 0,
    })
  } catch (error) {
    return { error: describeProviderError(error, parsed.data) }
  }

  await supabase
    .from("ai_provider_connections")
    .update({ last_verified_at: new Date().toISOString() })
    .eq("id", connection.id)

  revalidatePath("/app/settings/integrations")
  return { error: null, ok: "Connection verified." }
}

export async function setDefaultProvider(
  provider: string
): Promise<IntegrationActionState> {
  const parsed = providerSchema.safeParse(provider)
  if (!parsed.success) return { error: "Unknown provider." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error: clearError } = await supabase
    .from("ai_provider_connections")
    .update({ is_default: false })
    .eq("workspace_id", ctx.workspace.id)
  if (clearError) return { error: "Could not update the default provider." }

  const { error } = await supabase
    .from("ai_provider_connections")
    .update({ is_default: true })
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider", parsed.data)
  if (error) return { error: "Could not update the default provider." }

  revalidatePath("/app/settings/integrations")
  return { error: null, ok: "Default provider updated." }
}

export async function updateAiIncludeNotes(
  include: boolean
): Promise<IntegrationActionState> {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase
    .from("user_preferences")
    .update({ ai_include_notes: include })
    .eq("user_id", ctx.userId)
  if (error) return { error: "Could not update the preference." }

  revalidatePath("/app/settings/integrations")
  return { error: null }
}

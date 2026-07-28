import { APICallError } from "@ai-sdk/provider"
import { RetryError } from "ai"

// providers.ts is server-only; the shared module keeps this usable anywhere.
import {
  PROVIDER_LABELS,
  type AiProviderName,
} from "@/lib/ai/providers.shared"

/**
 * Provider failures arrive wrapped: the AI SDK retries, then throws a
 * RetryError whose `lastError` is the APICallError we actually care about.
 * Raw provider messages are long, link-heavy, and written for developers, so
 * we classify the common cases into something a trader reading Settings can
 * act on, and only fall back to the provider's own text when we can't.
 */

/** Unwraps RetryError to reach the underlying provider error. */
function unwrap(error: unknown): unknown {
  return RetryError.isInstance(error) ? error.lastError : error
}

/** The provider's `error.code`, when the response body carries one. */
function errorCode(error: APICallError): string | null {
  const body = error.responseBody
  if (!body) return null
  try {
    const parsed = JSON.parse(body) as { error?: { code?: unknown } }
    const code = parsed.error?.code
    return typeof code === "string" ? code : null
  } catch {
    return null
  }
}

const BILLING_URLS: Record<AiProviderName, string> = {
  openai: "platform.openai.com/settings/organization/billing",
  anthropic: "console.anthropic.com/settings/billing",
}

const KEY_URLS: Record<AiProviderName, string> = {
  openai: "platform.openai.com/api-keys",
  anthropic: "console.anthropic.com/settings/keys",
}

/**
 * Turns a provider error into a message that names the cause and the fix.
 * `provider` selects the right dashboard link, since the URLs differ.
 */
export function describeProviderError(
  error: unknown,
  provider: AiProviderName
): string {
  const label = PROVIDER_LABELS[provider]
  const inner = unwrap(error)

  if (!APICallError.isInstance(inner)) {
    const message = inner instanceof Error ? inner.message : "Unknown error"
    return `Couldn't reach ${label}: ${message.slice(0, 150)}`
  }

  const code = errorCode(inner)

  // 429 covers two very different problems. Out-of-credit is the one users hit
  // on first setup, and retrying never helps — so separate it from rate limits.
  if (inner.statusCode === 429) {
    if (code === "insufficient_quota") {
      return `Your ${label} account is out of credit. Add funds at ${BILLING_URLS[provider]}, then test again. (A spend limit is not the same as a balance — you need credits, not just a limit.)`
    }
    return `${label} is rate-limiting this key right now. Wait a moment and test again.`
  }

  if (inner.statusCode === 401) {
    return `${label} rejected this key. Check that it's still active at ${KEY_URLS[provider]}, then replace it below.`
  }

  if (inner.statusCode === 403) {
    return `This ${label} key isn't allowed to use the selected model. Pick a different model, or check the key's permissions at ${KEY_URLS[provider]}.`
  }

  if (inner.statusCode === 404) {
    return `${label} doesn't recognize the selected model. Pick a different one from the list above.`
  }

  if (inner.statusCode != null && inner.statusCode >= 500) {
    return `${label} is having trouble on their end. Try again in a few minutes.`
  }

  return `${label} rejected the request: ${inner.message.slice(0, 150)}`
}

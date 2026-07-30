import { after } from "next/server"

import { loadUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import {
  resolveTranscriptionModel,
  transcribeAudio,
} from "@/lib/ai/providers"
import { describeProviderError } from "@/lib/ai/errors"
import { createRateLimiter } from "@/lib/ai/rate-limit"
import {
  MAX_AUDIO_BYTES,
  buildTranscriptionPromptSeed,
  normalizeAudioMediaType,
} from "@/lib/ai/audio"
import { resolveUserSymbols } from "@/lib/trades/symbols"
import type { Json } from "@/lib/database.types"

/**
 * Speech-to-text for AI bulk entry.
 *
 * A route handler rather than a server action because server actions cap
 * request bodies at 1MB, and audio doesn't fit that.
 */

// decryptSecret uses node:crypto, which the edge runtime doesn't provide.
export const runtime = "nodejs"
export const maxDuration = 60

/**
 * Tighter than the chat route's 20-per-5-min: every request here is a paid
 * upstream call. An honest session makes about three (record, maybe
 * re-record, extract), so 8 leaves generous room for retries while the
 * daily cap bounds a script grinding away in the background.
 */
const transcribeLimiter = createRateLimiter(
  { limit: 8, windowMs: 10 * 60 * 1000 },
  { limit: 40, windowMs: 24 * 60 * 60 * 1000 }
)

const TOO_LARGE = "That recording is too long — keep it under 3 minutes."

export async function POST(request: Request) {
  // loadUserContext, not getUserContext: this is an API route, so an
  // unauthenticated caller gets a 401 rather than a redirect.
  const ctx = await loadUserContext()
  if (!ctx) {
    return Response.json({ error: "Not signed in." }, { status: 401 })
  }

  if (transcribeLimiter.check(ctx.userId)) {
    return Response.json(
      {
        error:
          "You've recorded a lot in a short time. Wait a few minutes and try again, or type your trades instead.",
      },
      { status: 429 }
    )
  }

  // Cheap rejection before buffering anything. Advisory only — the header is
  // absent on chunked bodies and trivially spoofed — so file.size is the
  // real check.
  const declaredLength = Number(request.headers.get("content-length") ?? 0)
  if (declaredLength > MAX_AUDIO_BYTES) {
    return Response.json({ error: TOO_LARGE }, { status: 413 })
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ error: "Invalid upload." }, { status: 400 })
  }

  const file = form.get("audio")
  if (!(file instanceof File)) {
    return Response.json({ error: "No audio received." }, { status: 400 })
  }
  if (file.size === 0) {
    return Response.json(
      { error: "Nothing was recorded — try again." },
      { status: 400 }
    )
  }
  // Also the guard against Next silently truncating oversized proxied
  // bodies: a truncated upload fails here instead of being transcribed as a
  // corrupt half-recording.
  if (file.size > MAX_AUDIO_BYTES) {
    return Response.json({ error: TOO_LARGE }, { status: 413 })
  }

  const mediaType = normalizeAudioMediaType(file.type)
  if (!mediaType) {
    return Response.json(
      { error: "That audio format isn't supported. Try recording again." },
      { status: 415 }
    )
  }

  const resolved = await resolveTranscriptionModel(ctx)
  if (!resolved) {
    return Response.json(
      {
        error:
          "Voice entry needs an OpenAI key. Add one in Settings → AI integrations.",
      },
      { status: 409 }
    )
  }

  const supabase = await createClient()
  const { data: setups } = await supabase
    .from("trade_setups")
    .select("name")
    .eq("workspace_id", ctx.workspace.id)
    .is("archived_at", null)
    .limit(30)

  // The user's own vocabulary, so spoken tickers come back as tickers.
  const promptSeed = buildTranscriptionPromptSeed(
    resolveUserSymbols(ctx.preferences.symbols),
    (setups ?? []).map((setup) => setup.name)
  )

  let text: string
  try {
    text = await transcribeAudio({
      model: resolved.model,
      audio: new Uint8Array(await file.arrayBuffer()),
      mediaType,
      promptSeed,
      // Navigating away shouldn't keep the upstream call running.
      abortSignal: request.signal,
    })
  } catch (error) {
    return Response.json(
      { error: describeProviderError(error, resolved.provider) },
      { status: 502 }
    )
  }

  if (!text) {
    return Response.json(
      {
        error:
          "We couldn't hear anything in that recording. Check your mic and try again.",
      },
      { status: 422 }
    )
  }

  // Usage trail for cost and abuse review: size and shape only, never the
  // audio and never the transcript. `after` rather than a floating promise,
  // since serverless freezes the instance once the response is sent.
  after(async () => {
    const { error } = await supabase.rpc("log_audit_event", {
      p_action: "import.transcribed",
      p_entity_type: "natural_language_import",
      p_detail: {
        bytes: file.size,
        mediaType,
        model: resolved.modelId,
        chars: text.length,
      } as Json,
    })
    if (error) console.error("failed to log transcription", error.message)
  })

  return Response.json({ text })
}

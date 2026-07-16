import "server-only"

import { createOpenAI } from "@ai-sdk/openai"
import { embedMany } from "ai"

import { createClient } from "@/lib/supabase/server"
import { chunkText } from "@/lib/ai/chunking"

/**
 * Embedding pipeline.
 *
 * Dimension 1536 = text-embedding-3-small, matching the
 * knowledge_chunks.embedding vector(1536) column. Milestone 5 adds
 * per-user BYO keys via Vault; until then the application-managed
 * OPENAI_API_KEY env var is used, and when it is absent the pipeline
 * is a silent no-op — saving content never depends on embeddings.
 */
export const EMBEDDING_MODEL = "text-embedding-3-small"

function getEmbedder() {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null
  return createOpenAI({ apiKey }).embeddingModel(EMBEDDING_MODEL)
}

export function embeddingsEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY)
}

export type EmbeddingSource = {
  workspaceId: string
  sourceType: "knowledge_entry" | "trade_note" | "daily_journal"
  sourceId: string
  sourceVersion: number
  text: string
  metadata?: Record<string, string>
}

/**
 * Replaces the stored chunks for a source with freshly embedded ones.
 * Passing empty text (or an archived source) just deletes existing chunks.
 * Errors are contained: callers save content first and treat embedding
 * failures as non-fatal.
 */
export async function syncSourceEmbeddings(
  source: EmbeddingSource
): Promise<{ chunks: number; skipped: boolean }> {
  const supabase = await createClient()

  // Drop all chunks for the source (any version) before re-inserting.
  await supabase
    .from("knowledge_chunks")
    .delete()
    .eq("workspace_id", source.workspaceId)
    .eq("source_type", source.sourceType)
    .eq("source_id", source.sourceId)

  const chunks = chunkText(source.text)
  if (chunks.length === 0) return { chunks: 0, skipped: false }

  const embedder = getEmbedder()
  if (!embedder) return { chunks: 0, skipped: true }

  const { embeddings } = await embedMany({
    model: embedder,
    values: chunks,
  })

  const rows = chunks.map((chunk, index) => ({
    workspace_id: source.workspaceId,
    source_type: source.sourceType,
    source_id: source.sourceId,
    source_version: source.sourceVersion,
    chunk_index: index,
    chunk_text: chunk,
    metadata: source.metadata ?? {},
    // pgvector accepts the JSON array string representation.
    embedding: JSON.stringify(embeddings[index]),
  }))

  const { error } = await supabase.from("knowledge_chunks").insert(rows)
  if (error) throw error

  return { chunks: rows.length, skipped: false }
}

"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import { syncSourceEmbeddings } from "@/lib/ai/embeddings"
import { knowledgeEntrySchema } from "@/lib/knowledge/schema"

export type KnowledgeActionState = { error: string | null }

function parseForm(formData: FormData) {
  return knowledgeEntrySchema.safeParse({
    entryType: formData.get("entryType"),
    title: formData.get("title"),
    body: formData.get("body"),
    exampleUsage: formData.get("exampleUsage") ?? undefined,
    tags: formData.get("tags") ?? undefined,
  })
}

/** Embedding text: title + body + example so acronym lookups match well. */
function embeddingText(values: {
  title: string
  body: string
  exampleUsage?: string
}): string {
  return [values.title, values.body, values.exampleUsage]
    .filter(Boolean)
    .join("\n\n")
}

async function reindexEntry(
  workspaceId: string,
  entryId: string,
  version: number,
  values: { title: string; body: string; exampleUsage?: string; entryType: string }
) {
  try {
    await syncSourceEmbeddings({
      workspaceId,
      sourceType: "knowledge_entry",
      sourceId: entryId,
      sourceVersion: version,
      text: embeddingText(values),
      metadata: { entry_type: values.entryType, title: values.title },
    })
  } catch (error) {
    // Content is saved regardless; embeddings can be rebuilt later.
    console.error("knowledge embedding sync failed", error)
  }
}

export async function createKnowledgeEntry(
  _prev: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  const parsed = parseForm(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data: entry, error } = await supabase
    .from("knowledge_entries")
    .insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.userId,
      entry_type: parsed.data.entryType,
      title: parsed.data.title,
      body: parsed.data.body,
      example_usage: parsed.data.exampleUsage || null,
      tags: parsed.data.tags,
    })
    .select("id, current_version")
    .single()
  if (error || !entry) {
    return { error: "Could not save the entry. Please try again." }
  }

  await reindexEntry(ctx.workspace.id, entry.id, entry.current_version, parsed.data)

  revalidatePath("/app/knowledge")
  redirect(`/app/knowledge?saved=1`)
}

export async function updateKnowledgeEntry(
  entryId: string,
  _prev: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  const idParse = z.uuid().safeParse(entryId)
  if (!idParse.success) return { error: "Unknown entry." }

  const parsed = parseForm(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data: existing } = await supabase
    .from("knowledge_entries")
    .select("id, title, body, current_version")
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle()
  if (!existing) return { error: "Entry not found." }

  // Version only when the content the AI relies on actually changed.
  const contentChanged =
    existing.title !== parsed.data.title || existing.body !== parsed.data.body
  const nextVersion = contentChanged
    ? existing.current_version + 1
    : existing.current_version

  if (contentChanged) {
    const { error: versionError } = await supabase
      .from("knowledge_entry_versions")
      .insert({
        entry_id: existing.id,
        workspace_id: ctx.workspace.id,
        version: existing.current_version,
        title: existing.title,
        body: existing.body,
      })
    if (versionError) {
      return { error: "Could not snapshot the previous version." }
    }
  }

  const { error } = await supabase
    .from("knowledge_entries")
    .update({
      entry_type: parsed.data.entryType,
      title: parsed.data.title,
      body: parsed.data.body,
      example_usage: parsed.data.exampleUsage || null,
      tags: parsed.data.tags,
      current_version: nextVersion,
    })
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
  if (error) return { error: "Could not update the entry." }

  await reindexEntry(ctx.workspace.id, existing.id, nextVersion, parsed.data)

  revalidatePath("/app/knowledge")
  revalidatePath(`/app/knowledge/${existing.id}`)
  // Back to the list, like creating an entry does. Redirecting to this same
  // edit page left the form sitting there unchanged, which reads as "nothing
  // happened" even though the save went through.
  redirect(`/app/knowledge?saved=1`)
}

export async function setKnowledgeEntryArchived(
  entryId: string,
  archived: boolean
): Promise<KnowledgeActionState> {
  const idParse = z.uuid().safeParse(entryId)
  if (!idParse.success) return { error: "Unknown entry." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data: entry, error } = await supabase
    .from("knowledge_entries")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
    .select("id, title, body, example_usage, entry_type, current_version")
    .maybeSingle()
  if (error || !entry) return { error: "Could not update the entry." }

  // Archived entries leave retrieval entirely; unarchiving re-embeds.
  try {
    await syncSourceEmbeddings({
      workspaceId: ctx.workspace.id,
      sourceType: "knowledge_entry",
      sourceId: entry.id,
      sourceVersion: entry.current_version,
      text: archived
        ? ""
        : embeddingText({
            title: entry.title,
            body: entry.body,
            exampleUsage: entry.example_usage ?? undefined,
          }),
      metadata: { entry_type: entry.entry_type, title: entry.title },
    })
  } catch (error) {
    console.error("knowledge embedding sync failed", error)
  }

  revalidatePath("/app/knowledge")
  return { error: null }
}

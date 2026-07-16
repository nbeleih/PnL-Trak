import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import {
  knowledgeEntryTypeValues,
  type KnowledgeEntryType,
} from "@/lib/knowledge/schema"

export type KnowledgeFilters = {
  type?: string
  q?: string
  includeArchived?: boolean
}

export async function listKnowledgeEntries(filters: KnowledgeFilters = {}) {
  const ctx = await getUserContext()
  const supabase = await createClient()

  let query = supabase
    .from("knowledge_entries")
    .select(
      "id, entry_type, title, body, tags, current_version, archived_at, updated_at"
    )
    .eq("workspace_id", ctx.workspace.id)
    .order("updated_at", { ascending: false })
    .limit(200)

  if (!filters.includeArchived) query = query.is("archived_at", null)

  if (
    filters.type &&
    (knowledgeEntryTypeValues as readonly string[]).includes(filters.type)
  ) {
    query = query.eq("entry_type", filters.type as KnowledgeEntryType)
  }

  if (filters.q?.trim()) {
    query = query.textSearch("fts", filters.q.trim(), {
      type: "websearch",
      config: "english",
    })
  }

  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

export async function getKnowledgeEntry(entryId: string) {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const [entryRes, versionsRes] = await Promise.all([
    supabase
      .from("knowledge_entries")
      .select("*")
      .eq("id", entryId)
      .eq("workspace_id", ctx.workspace.id)
      .maybeSingle(),
    supabase
      .from("knowledge_entry_versions")
      .select("version, title, body, created_at")
      .eq("entry_id", entryId)
      .eq("workspace_id", ctx.workspace.id)
      .order("version", { ascending: false })
      .limit(10),
  ])

  return {
    entry: entryRes.data,
    versions: versionsRes.data ?? [],
  }
}

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"

/**
 * Full data export (GDPR-style): everything the user owns, as JSON.
 * RLS scopes every query; encrypted provider keys are intentionally
 * excluded — only their masked hints ship.
 */
export async function GET() {
  const ctx = await getUserContext()
  const supabase = await createClient()
  const ws = ctx.workspace.id

  const [
    trades,
    setups,
    setupLinks,
    strategies,
    tags,
    journals,
    accounts,
    knowledge,
    knowledgeVersions,
    conversations,
    messages,
    imports,
    importRecords,
    providerConnections,
    auditEvents,
  ] = await Promise.all([
    supabase.from("trades").select("*").eq("workspace_id", ws),
    supabase.from("trade_setups").select("*").eq("workspace_id", ws),
    supabase.from("trade_setup_links").select("*"),
    supabase.from("strategies").select("*").eq("workspace_id", ws),
    supabase.from("tags").select("*").eq("workspace_id", ws),
    supabase.from("daily_journals").select("*").eq("workspace_id", ws),
    supabase.from("trading_accounts").select("*").eq("workspace_id", ws),
    supabase.from("knowledge_entries").select("*").eq("workspace_id", ws),
    supabase.from("knowledge_entry_versions").select("*").eq("workspace_id", ws),
    supabase.from("ai_conversations").select("*").eq("workspace_id", ws),
    supabase.from("ai_messages").select("*").eq("workspace_id", ws),
    supabase.from("natural_language_imports").select("*").eq("workspace_id", ws),
    supabase
      .from("natural_language_import_records")
      .select("*")
      .eq("workspace_id", ws),
    supabase
      .from("ai_provider_connections")
      .select("provider, key_hint, chat_model, import_model, is_default, created_at")
      .eq("workspace_id", ws),
    supabase.from("audit_events").select("*").eq("workspace_id", ws),
  ])

  const payload = {
    exportedAt: new Date().toISOString(),
    application: "PnL Trak",
    profile: { display_name: ctx.profile.display_name, email: ctx.email },
    preferences: ctx.preferences,
    workspace: { id: ws, name: ctx.workspace.name },
    trades: trades.data ?? [],
    tradeSetups: setups.data ?? [],
    tradeSetupLinks: setupLinks.data ?? [],
    strategies: strategies.data ?? [],
    tags: tags.data ?? [],
    dailyJournals: journals.data ?? [],
    tradingAccounts: accounts.data ?? [],
    knowledgeEntries: knowledge.data ?? [],
    knowledgeEntryVersions: knowledgeVersions.data ?? [],
    aiConversations: conversations.data ?? [],
    aiMessages: messages.data ?? [],
    naturalLanguageImports: imports.data ?? [],
    naturalLanguageImportRecords: importRecords.data ?? [],
    aiProviderConnections: providerConnections.data ?? [],
    auditEvents: auditEvents.data ?? [],
  }

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="pnl-trak-export.json"`,
      "Cache-Control": "no-store",
    },
  })
}

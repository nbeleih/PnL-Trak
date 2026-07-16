-- ============================================================
-- 0014: Covering indexes for FKs flagged by the performance linter.
-- The created_by/owner_id ones also speed up account-deletion
-- cascades (auth.users delete scans every referencing table).
-- ============================================================

create index if not exists workspaces_owner_idx on public.workspaces (owner_id);
create index if not exists trades_created_by_idx on public.trades (created_by);
create index if not exists daily_journals_created_by_idx on public.daily_journals (created_by);
create index if not exists knowledge_entries_created_by_idx on public.knowledge_entries (created_by);
create index if not exists ai_conversations_created_by_idx on public.ai_conversations (created_by);
create index if not exists ai_provider_connections_created_by_idx on public.ai_provider_connections (created_by);
create index if not exists nl_imports_created_by_idx on public.natural_language_imports (created_by);
create index if not exists audit_events_user_idx on public.audit_events (user_id);

create index if not exists ai_messages_workspace_idx on public.ai_messages (workspace_id);
create index if not exists ai_analysis_sources_workspace_idx on public.ai_analysis_sources (workspace_id);
create index if not exists knowledge_entry_versions_workspace_idx on public.knowledge_entry_versions (workspace_id);
create index if not exists nl_import_records_workspace_idx on public.natural_language_import_records (workspace_id);
create index if not exists nl_import_records_trade_idx on public.natural_language_import_records (trade_id);
create index if not exists trade_attachments_workspace_idx on public.trade_attachments (workspace_id);
create index if not exists daily_journal_attachments_workspace_idx on public.daily_journal_attachments (workspace_id);
create index if not exists ai_analysis_runs_conversation_idx on public.ai_analysis_runs (conversation_id);
create index if not exists ai_analysis_runs_message_idx on public.ai_analysis_runs (message_id);
create index if not exists trade_rules_strategy_idx on public.trade_rules (strategy_id);
create index if not exists trade_rule_evaluations_rule_idx on public.trade_rule_evaluations (rule_id);
create index if not exists trade_setups_strategy_idx on public.trade_setups (strategy_id);

-- ============================================================
-- 0003: Knowledge base, embeddings, AI providers,
--       conversations, imports, audit
-- ============================================================

-- ---------- Knowledge base ----------
create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  entry_type public.knowledge_entry_type not null,
  title text not null,
  body text not null default '',
  example_usage text,
  tags text[] not null default '{}',
  current_version integer not null default 1,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index knowledge_entries_workspace_idx
  on public.knowledge_entries (workspace_id, entry_type);
create index knowledge_entries_fts_idx on public.knowledge_entries
  using gin (to_tsvector('english', title || ' ' || body));
create trigger knowledge_entries_updated_at
  before update on public.knowledge_entries
  for each row execute function public.set_updated_at();

create table public.knowledge_entry_versions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.knowledge_entries (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  version integer not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  unique (entry_id, version)
);

-- ---------- Embedding chunks ----------
-- One table for all embedded content, discriminated by source_type.
-- Dimension 1536 = OpenAI text-embedding-3-small (documented default).
create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  source_type text not null check (source_type in
    ('knowledge_entry', 'trade_note', 'daily_journal')),
  source_id uuid not null,
  source_version integer not null default 1,
  chunk_index integer not null default 0,
  chunk_text text not null,
  metadata jsonb not null default '{}',
  embedding extensions.vector(1536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_type, source_id, source_version, chunk_index)
);

create index knowledge_chunks_workspace_idx on public.knowledge_chunks (workspace_id);
create index knowledge_chunks_source_idx on public.knowledge_chunks (source_type, source_id);
create index knowledge_chunks_embedding_idx on public.knowledge_chunks
  using hnsw (embedding extensions.vector_cosine_ops);
create trigger knowledge_chunks_updated_at
  before update on public.knowledge_chunks
  for each row execute function public.set_updated_at();

-- ---------- AI provider connections ----------
-- API keys live in Supabase Vault (vault.secrets); this table stores only
-- the vault secret id and a masked hint. Keys are decrypted exclusively in
-- server-side code using the service role.
create table public.ai_provider_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  provider public.ai_provider not null,
  vault_secret_id uuid not null,
  key_hint text not null default '',
  chat_model text,
  import_model text,
  embedding_model text,
  is_default boolean not null default false,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider)
);

create index ai_provider_connections_workspace_idx
  on public.ai_provider_connections (workspace_id);
create trigger ai_provider_connections_updated_at
  before update on public.ai_provider_connections
  for each row execute function public.set_updated_at();

-- ---------- AI conversations ----------
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  title text not null default 'New conversation',
  provider public.ai_provider,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_conversations_workspace_idx
  on public.ai_conversations (workspace_id, updated_at desc);
create trigger ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text not null,
  tool_calls jsonb,
  created_at timestamptz not null default now()
);
create index ai_messages_conversation_idx
  on public.ai_messages (conversation_id, created_at);

create table public.ai_analysis_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  conversation_id uuid references public.ai_conversations (id) on delete set null,
  message_id uuid references public.ai_messages (id) on delete set null,
  provider public.ai_provider not null,
  model text not null,
  question text not null,
  filters jsonb not null default '{}',
  date_range daterange,
  sample_size integer,
  status text not null default 'completed'
    check (status in ('running', 'completed', 'failed')),
  error text,
  created_at timestamptz not null default now()
);
create index ai_analysis_runs_workspace_idx
  on public.ai_analysis_runs (workspace_id, created_at desc);

-- Evidence links: which records supported which answer.
create table public.ai_analysis_sources (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.ai_analysis_runs (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  source_type text not null check (source_type in
    ('trade', 'daily_journal', 'knowledge_entry', 'metric')),
  source_id uuid,
  detail jsonb not null default '{}'
);
create index ai_analysis_sources_run_idx on public.ai_analysis_sources (run_id);

-- ---------- Natural-language imports ----------
create table public.natural_language_imports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  source_text text not null,
  detected_timezone text,
  provider public.ai_provider,
  model text,
  parsed_result jsonb,
  status public.import_status not null default 'draft',
  error text,
  -- Client-supplied idempotency key prevents duplicate submissions.
  idempotency_key text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, idempotency_key)
);
create index nl_imports_workspace_idx
  on public.natural_language_imports (workspace_id, created_at desc);
create trigger nl_imports_updated_at
  before update on public.natural_language_imports
  for each row execute function public.set_updated_at();

create table public.natural_language_import_records (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.natural_language_imports (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  record_index integer not null,
  source_text_fragment text,
  parsed jsonb not null,
  confidence numeric(4, 3),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'rejected')),
  trade_id uuid references public.trades (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (import_id, record_index)
);
create index nl_import_records_import_idx
  on public.natural_language_import_records (import_id);

-- ---------- Audit ----------
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_events_workspace_idx
  on public.audit_events (workspace_id, created_at desc);

-- ---------- RLS ----------
alter table public.knowledge_entries enable row level security;
alter table public.knowledge_entry_versions enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.ai_provider_connections enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_analysis_runs enable row level security;
alter table public.ai_analysis_sources enable row level security;
alter table public.natural_language_imports enable row level security;
alter table public.natural_language_import_records enable row level security;
alter table public.audit_events enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'knowledge_entries', 'knowledge_entry_versions', 'knowledge_chunks',
    'ai_conversations', 'ai_messages', 'ai_analysis_runs', 'ai_analysis_sources',
    'natural_language_imports', 'natural_language_import_records'
  ]
  loop
    execute format(
      'create policy "%1$s: member read" on public.%1$s for select using (public.is_workspace_member(workspace_id));', t);
    execute format(
      'create policy "%1$s: editor insert" on public.%1$s for insert with check (public.is_workspace_editor(workspace_id));', t);
    execute format(
      'create policy "%1$s: editor update" on public.%1$s for update using (public.is_workspace_editor(workspace_id)) with check (public.is_workspace_editor(workspace_id));', t);
    execute format(
      'create policy "%1$s: editor delete" on public.%1$s for delete using (public.is_workspace_editor(workspace_id));', t);
  end loop;
end;
$$;

-- Provider connections: readable/writable only by the user who created them
-- (keys are personal even inside a future shared workspace).
create policy "ai_provider_connections: own read" on public.ai_provider_connections
  for select using ((select auth.uid()) = created_by);
create policy "ai_provider_connections: own insert" on public.ai_provider_connections
  for insert with check ((select auth.uid()) = created_by and public.is_workspace_editor(workspace_id));
create policy "ai_provider_connections: own update" on public.ai_provider_connections
  for update using ((select auth.uid()) = created_by) with check ((select auth.uid()) = created_by);
create policy "ai_provider_connections: own delete" on public.ai_provider_connections
  for delete using ((select auth.uid()) = created_by);

-- Audit events: members can read their workspace's log; inserts happen
-- server-side (service role bypasses RLS). No update/delete policies.
create policy "audit_events: member read" on public.audit_events
  for select using (workspace_id is not null and public.is_workspace_member(workspace_id));

-- ============================================================
-- 0008: Knowledge search
--  - Generated tsvector column for full-text search on entries
--    (replaces the expression index so supabase-js .textSearch works)
--  - match_knowledge_chunks RPC for semantic retrieval.
--    SECURITY INVOKER on purpose: RLS on knowledge_chunks scopes
--    results to the caller's workspaces.
-- ============================================================

drop index if exists public.knowledge_entries_fts_idx;

alter table public.knowledge_entries
  add column fts tsvector
  generated always as (to_tsvector('english', title || ' ' || body)) stored;

create index knowledge_entries_fts_idx
  on public.knowledge_entries using gin (fts);

create or replace function public.match_knowledge_chunks(
  query_embedding extensions.vector(1536),
  match_count integer default 8,
  min_similarity double precision default 0.0
)
returns table (
  id uuid,
  source_type text,
  source_id uuid,
  chunk_text text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
as $$
  select
    c.id,
    c.source_type,
    c.source_id,
    c.chunk_text,
    c.metadata,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.knowledge_chunks c
  where c.embedding is not null
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit least(match_count, 50);
$$;

revoke execute on function public.match_knowledge_chunks(extensions.vector, integer, double precision) from public, anon;
grant execute on function public.match_knowledge_chunks(extensions.vector, integer, double precision) to authenticated;

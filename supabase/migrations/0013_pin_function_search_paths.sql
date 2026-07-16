-- ============================================================
-- 0013: Pin search_path on functions flagged by the security linter.
-- match_knowledge_chunks keeps 'extensions' in scope because the
-- pgvector <=> operator lives there; confirm_nl_import references
-- everything schema-qualified so it gets the empty path.
-- ============================================================

alter function public.match_knowledge_chunks(extensions.vector, integer, double precision)
  set search_path = extensions;

alter function public.confirm_nl_import(uuid, jsonb)
  set search_path = '';

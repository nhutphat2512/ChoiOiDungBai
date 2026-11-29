-- REVIEW and execute manually only. No production migration is run by Codex.
begin;
create or replace function public.cleanup_experience_analytics() returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare affected bigint;
begin
 delete from public.app_documents
 where (key like 'analytics-day:%' or key like 'analytics-limit:%')
 and case
 when value->>'expiresAt' ~ '^[0-9]{10,16}$' then (value->>'expiresAt')::numeric
 when value->>'until' ~ '^[0-9]{10,16}$' then (value->>'until')::numeric
 else null end < extract(epoch from clock_timestamp())*1000;
 get diagnostics affected = row_count;
 return affected;
end $$;
revoke all on function public.cleanup_experience_analytics() from public, anon, authenticated;
grant execute on function public.cleanup_experience_analytics() to service_role;
commit;
-- Rollback: drop function if exists public.cleanup_experience_analytics();
-- Never delete credentials, game resources, audio or subtitle records to roll back analytics.

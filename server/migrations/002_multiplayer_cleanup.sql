-- Optional housekeeping only. REVIEW and apply manually; never run automatically on production.
-- Room/session documents use the existing RLS-protected app_documents table.
begin;
create or replace function public.cleanup_multiplayer_documents() returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare affected bigint;
begin
 delete from public.app_documents
 where (key like 'mp-room:%' or key like 'mp-session:%' or key like 'mp-limit:%' or key like 'mp-presence:%')
 and case
 when value->>'expiresAt' ~ '^[0-9]{10,16}$' then (value->>'expiresAt')::numeric
 when value->>'expires' ~ '^[0-9]{10,16}$' then (value->>'expires')::numeric
 when value->>'until' ~ '^[0-9]{10,16}$' then (value->>'until')::numeric
 else null end < extract(epoch from clock_timestamp())*1000;
 get diagnostics affected = row_count;
 return affected;
end $$;
revoke all on function public.cleanup_multiplayer_documents() from public, anon, authenticated;
grant execute on function public.cleanup_multiplayer_documents() to service_role;
commit;
-- Rollback function only: drop function if exists public.cleanup_multiplayer_documents();
-- Do NOT delete credentials/CMS/game documents when rolling back multiplayer.

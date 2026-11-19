create table if not exists public.app_documents (key text primary key, value jsonb not null);
alter table public.app_documents enable row level security;
revoke all on public.app_documents from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.app_documents to service_role;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('game','game',false,33554432,array['image/png','image/webp','image/jpeg','audio/mpeg','audio/wav'])
on conflict(id) do nothing;

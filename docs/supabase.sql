-- Members: the table for private notes and its rules.
-- Run this once in Supabase -> SQL Editor.

create table if not exists public.notes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;

grant select, insert, delete on public.notes to authenticated;

drop policy if exists "read own notes" on public.notes;
create policy "read own notes" on public.notes
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "insert own notes" on public.notes;
create policy "insert own notes" on public.notes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "delete own notes" on public.notes;
create policy "delete own notes" on public.notes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

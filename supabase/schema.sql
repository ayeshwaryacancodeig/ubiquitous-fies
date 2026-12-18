-- Run this once in Supabase: SQL Editor > New query > paste > Run.
create table progress (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}', updated_at timestamptz default now());
alter table progress enable row level security;
create policy "own progress" on progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table games (
  id text primary key,
  owner uuid not null references auth.users on delete cascade,
  doc jsonb not null,
  likes int not null default 0,
  approved boolean not null default false,   -- you flip this to true after reviewing a game
  created_at timestamptz default now());
alter table games enable row level security;
create policy "see approved or own" on games for select using (approved or auth.uid() = owner);
create policy "add own, unapproved" on games for insert
  with check (auth.uid() = owner and approved = false and likes = 0);
create policy "delete own" on games for delete using (auth.uid() = owner);

create table usage (
  id bigint generated always as identity primary key,
  user_id uuid not null, at timestamptz default now());
alter table usage enable row level security;  -- no policies: only the server key can touch it

create function like_game(gid text) returns void language sql security definer
  set search_path = public as $$ update games set likes = likes + 1 where id = gid and approved; $$;
grant execute on function like_game(text) to authenticated;

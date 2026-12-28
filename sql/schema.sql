-- 수학 AA HL 앱 전용 표. 공부 데스크, 물리 HL과 같은 Supabase 프로젝트를 쓰지만 표는 따로 둔다.
-- 읽을 수 있는 사람은 math_access에 적힌 계정뿐이다. 가입만 해서는 자료가 보이지 않는다.
create table if not exists public.math_access (user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.math_topics (id text primary key, v integer not null default 1, data jsonb not null, updated_at timestamptz not null default now());
-- 제작 원본. 아무 계정에도 보이지 않는다(관리자 접속으로만 읽는다)
create table if not exists public.math_src (path text primary key, body text not null, updated_at timestamptz not null default now());
create table if not exists public.math_progress (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item text not null check (length(item) <= 60),
  data jsonb not null check (octet_length(data::text) <= 20000),
  updated_at timestamptz not null default now(),
  primary key (owner_id, item)
);
alter table public.math_access enable row level security;
alter table public.math_topics enable row level security;
alter table public.math_src enable row level security;
alter table public.math_progress enable row level security;
revoke all on public.math_access, public.math_topics, public.math_src, public.math_progress from public, anon, authenticated;
grant select on public.math_access, public.math_topics to authenticated;
grant select, insert, update, delete on public.math_progress to authenticated;
create policy "Own access row" on public.math_access for select to authenticated using ((select auth.uid()) = user_id);
create policy "Listed users read topics" on public.math_topics for select to authenticated using (exists (select 1 from public.math_access a where a.user_id = (select auth.uid())));
create policy "Own progress" on public.math_progress for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

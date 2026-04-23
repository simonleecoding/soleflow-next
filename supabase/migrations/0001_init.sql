-- SoleFlow initial schema
-- Multi-tenant; every row belongs to a user; RLS enforces `user_id = auth.uid()` on all tables.
-- Soft delete via `deleted_at`; the TS layer maps this to `isDeleted` at the repository boundary.

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";  -- for goal "one main per user" exclusion constraint


-- ===== Shared trigger: bump updated_at on UPDATE =====

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;


-- ===== user_profiles (1:1 with auth.users) =====

create table public.user_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  name         text not null default '親愛的創業者',
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger user_profiles_set_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

alter table public.user_profiles enable row level security;
create policy "own profile" on public.user_profiles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== clients =====

create table public.clients (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  name              text not null,
  contact_info      text not null default '',
  note              text not null default '',
  last_interaction  date,
  status            text not null default 'ACTIVE' check (status in ('ACTIVE','ARCHIVED')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz
);

create index clients_user_id_active_idx
  on public.clients (user_id)
  where deleted_at is null;

create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

alter table public.clients enable row level security;
create policy "own clients" on public.clients for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== projects =====

create table public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  description  text,
  status       text not null check (status in ('PLANNING','ACTIVE','PAUSED','COMPLETED')),
  start_date   date not null,
  end_date     date,
  client_id    uuid references public.clients(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

create index projects_user_id_status_idx
  on public.projects (user_id, status)
  where deleted_at is null;

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;
create policy "own projects" on public.projects for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== tags =====

create table public.tags (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  color       text not null,
  category    text not null check (category in ('INCOME','EXPENSE','WORKTIME','JOURNAL')),
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  -- one live tag per (user, category, name)
  constraint tags_unique_name
    exclude using gist (
      user_id with =,
      category with =,
      name with =
    ) where (deleted_at is null)
);

alter table public.tags enable row level security;
create policy "own tags" on public.tags for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== records =====
-- `tags` is a text[] of tag names (not ids) to match the existing client behavior.

create table public.records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  type        text not null check (type in ('INCOME','EXPENSE','WORKTIME','JOURNAL')),
  amount      numeric(12,2) not null default 0,
  date        date not null,
  category    text not null,
  tags        text[] not null default '{}',
  project_id  uuid references public.projects(id) on delete set null,
  client_id   uuid references public.clients(id) on delete set null,
  note        text,
  duration    integer,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create index records_user_date_idx
  on public.records (user_id, date desc)
  where deleted_at is null;

create index records_tags_gin_idx
  on public.records using gin (tags);

create trigger records_set_updated_at
  before update on public.records
  for each row execute function public.set_updated_at();

alter table public.records enable row level security;
create policy "own records" on public.records for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== goal_cards =====

create table public.goal_cards (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null,
  type          text not null check (type in ('REVENUE','COUNT','NET','INCOME')),
  target_value  numeric(12,2) not null,
  start_date    date not null,
  end_date      date not null,
  status        text not null check (status in ('ACTIVE','ARCHIVED','COMPLETED','CONCLUDED')),
  is_main       boolean not null default false,
  tags          text[] not null default '{}',
  linked_tag    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  -- at most one live main goal per user
  constraint goal_cards_one_main_per_user
    exclude using gist (user_id with =)
    where (is_main and deleted_at is null)
);

create trigger goal_cards_set_updated_at
  before update on public.goal_cards
  for each row execute function public.set_updated_at();

alter table public.goal_cards enable row level security;
create policy "own goals" on public.goal_cards for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== 5 active-goal cap per user =====
-- Enforced server-side so the UI cap is defense in depth, not the authority.

create or replace function public.enforce_active_goal_cap()
returns trigger language plpgsql as $$
declare
  live_active integer;
begin
  if new.deleted_at is null and new.status in ('ACTIVE','CONCLUDED') then
    select count(*) into live_active
    from public.goal_cards
    where user_id = new.user_id
      and deleted_at is null
      and status in ('ACTIVE','CONCLUDED')
      and id <> new.id;
    if live_active >= 5 then
      raise exception 'active goal cap reached: a user may have at most 5 active/concluded goals';
    end if;
  end if;
  return new;
end $$;

create trigger goal_cards_enforce_cap
  before insert or update on public.goal_cards
  for each row execute function public.enforce_active_goal_cap();


-- ===== Signup hook: create profile + seed four default tags =====

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_profiles (user_id) values (new.id);
  insert into public.tags (user_id, name, color, category) values
    (new.id, '服務收入', '#789c8a', 'INCOME'),
    (new.id, '日常開支', '#fb7185', 'EXPENSE'),
    (new.id, '深度工作', '#d68c76', 'WORKTIME'),
    (new.id, '心情筆記', '#a8a29e', 'JOURNAL');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

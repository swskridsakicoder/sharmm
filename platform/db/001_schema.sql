-- Portfolio platform schema. Safe to apply repeatedly.
create or replace function app_user_id() returns uuid
language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid;
$$;

create or replace function app_user_role() returns text
language sql stable as $$
  select coalesce(nullif(current_setting('app.user_role', true), ''), 'anonymous');
$$;

create or replace function app_is_admin() returns boolean
language sql stable as $$
  select app_user_role() = 'admin';
$$;

create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  kind text not null check (kind in ('image','audio','video','model','file')),
  storage_key text not null unique,
  original_name text not null,
  mime text not null,
  size bigint not null check (size >= 0),
  width integer,
  height integer,
  duration integer,
  checksum text not null,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 80),
  bio text not null default '',
  avatar_asset_id uuid references media_assets(id) on delete set null,
  password_hash text not null,
  role text not null default 'user' check (role in ('user','editor','admin')),
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'media_assets_owner_fk') then
    alter table media_assets add constraint media_assets_owner_fk
      foreign key (owner_id) references users(id) on delete cascade;
  end if;
end $$;

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);

create table if not exists password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists profile_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  layout_key text not null,
  description text not null default '',
  icon text not null default 'sparkles',
  sort_order integer not null default 0
);

create table if not exists profile_categories (
  id uuid primary key default gen_random_uuid(),
  type_id uuid not null references profile_types(id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  constraint profile_categories_type_slug_key unique (type_id, slug),
  constraint profile_categories_id_type_key unique (id, type_id)
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 0
);

create table if not exists public_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  type_id uuid not null references profile_types(id),
  category_id uuid references profile_categories(id) on delete set null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}$'),
  name text not null check (char_length(name) between 1 and 100),
  tagline text not null default '' check (char_length(tagline) <= 180),
  description text not null default '' check (char_length(description) <= 8000),
  avatar_asset_id uuid references media_assets(id) on delete set null,
  cover_asset_id uuid references media_assets(id) on delete set null,
  contacts jsonb not null default '{}'::jsonb,
  socials jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','public','hidden')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type_id, slug),
  constraint public_profiles_category_type_fkey
    foreign key (category_id, type_id) references profile_categories(id, type_id) on delete restrict
);
create index if not exists profiles_status_idx on public_profiles(status, published_at desc);
create index if not exists profiles_owner_idx on public_profiles(owner_id);
create index if not exists profiles_featured_idx on public_profiles(featured) where featured;
create index if not exists profiles_search_idx on public_profiles using gin (
  to_tsvector('simple', name || ' ' || tagline || ' ' || description)
);

create table if not exists profile_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public_profiles(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  role text not null check (role in ('owner','editor')),
  display_name text not null,
  position text not null default '',
  avatar_asset_id uuid references media_assets(id) on delete set null,
  sort_order integer not null default 0,
  unique (profile_id, user_id)
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  description text not null default '' check (char_length(description) <= 2000),
  kind text not null default 'image' check (kind in ('image','audio','3d','video','case')),
  category_id uuid references categories(id) on delete set null,
  body text not null default '' check (char_length(body) <= 12000),
  result text not null default '' check (char_length(result) <= 4000),
  cover_asset_id uuid references media_assets(id) on delete set null,
  external_links jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  visibility text not null default 'public' check (visibility in ('public','hidden')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, slug)
);
create index if not exists projects_profile_idx on projects(profile_id, visibility, published_at desc);

create table if not exists project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  asset_id uuid not null references media_assets(id) on delete cascade,
  kind text not null default 'image' check (kind in ('image','audio','video','model','file')),
  position integer not null default 0,
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists project_media_project_idx on project_media(project_id, position);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public_profiles(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  parent_id uuid references comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'visible' check (status in ('visible','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists comments_profile_idx on comments(profile_id, parent_id, created_at);
create index if not exists comments_user_idx on comments(user_id, created_at desc);

create table if not exists comment_reactions (
  comment_id uuid not null references comments(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications(user_id, read_at, created_at desc);

create table if not exists favorites (
  user_id uuid not null references users(id) on delete cascade,
  profile_id uuid not null references public_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, profile_id)
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references users(id) on delete cascade,
  profile_id uuid references public_profiles(id) on delete cascade,
  comment_id uuid references comments(id) on delete cascade,
  reason text not null check (reason in ('spam','abuse','offtopic','other')),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references users(id) on delete set null
);
create index if not exists reports_status_idx on reports(status, created_at desc);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'public_profiles' and column_name = 'details'
  ) then
    alter table public_profiles add column details jsonb not null default '{}'::jsonb;
  end if;
end $$;

drop view if exists profile_card_view;
create or replace view profile_card_view as
select
  p.*,
  pt.slug as type_slug,
  pt.name as type_name,
  pt.layout_key as layout_key,
  pc.slug as category_slug,
  pc.name as category_name,
  u.username as owner_username,
  u.display_name as owner_name,
  (select count(*)::int from projects pr where pr.profile_id = p.id and pr.visibility = 'public') as project_count,
  (select count(*)::int from comments c where c.profile_id = p.id and c.status = 'visible') as comment_count,
  (select count(*)::int from favorites f where f.profile_id = p.id) as favorite_count
from public_profiles p
join profile_types pt on pt.id = p.type_id
left join profile_categories pc on pc.id = p.category_id
join users u on u.id = p.owner_id;

alter table users force row level security;
alter table media_assets force row level security;
alter table sessions force row level security;
alter table password_reset_tokens force row level security;
alter table public_profiles force row level security;
alter table profile_members force row level security;
alter table projects force row level security;
alter table project_media force row level security;
alter table comments force row level security;
alter table comment_reactions force row level security;
alter table notifications force row level security;
alter table favorites force row level security;
alter table reports force row level security;
alter table audit_log force row level security;

alter table users enable row level security;
alter table media_assets enable row level security;
alter table sessions enable row level security;
alter table password_reset_tokens enable row level security;
alter table public_profiles enable row level security;
alter table profile_members enable row level security;
alter table projects enable row level security;
alter table project_media enable row level security;
alter table comments enable row level security;
alter table comment_reactions enable row level security;
alter table notifications enable row level security;
alter table favorites enable row level security;
alter table reports enable row level security;
alter table audit_log enable row level security;

create or replace function app_owns_profile(p_profile_id uuid) returns boolean
language sql stable as $$
  select exists (
    select 1 from public_profiles p
    where p.id = p_profile_id and p.owner_id = app_user_id()
  );
$$;

-- Authentication helpers run with definer rights so a visitor can sign in before a session exists.
create or replace function create_account(p_email text, p_username text, p_name text, p_hash text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into users(email, username, display_name, password_hash)
  values (lower(p_email), p_username, p_name, p_hash)
  returning id into v_id;
  return v_id;
end $$;

create or replace function lookup_user_by_email(p_email text)
returns table(id uuid, password_hash text, role text, display_name text, username text)
language sql security definer set search_path = public as $$
  select u.id, u.password_hash, u.role, u.display_name, u.username from users u where u.email = lower(p_email);
$$;

create or replace function lookup_session(p_hash text)
returns table(user_id uuid, expires_at timestamptz)
language sql security definer set search_path = public as $$
  select s.user_id, s.expires_at from sessions s where s.token_hash = p_hash and s.expires_at > now();
$$;

create or replace function create_session(p_user uuid, p_hash text, p_expires timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into sessions(user_id, token_hash, expires_at) values (p_user, p_hash, p_expires) returning id into v_id;
  return v_id;
end $$;

create or replace function delete_session(p_hash text)
returns void language sql security definer set search_path = public as $$
  delete from sessions where token_hash = p_hash;
$$;

create or replace function lookup_reset_token(p_hash text)
returns table(user_id uuid, expires_at timestamptz, used_at timestamptz)
language sql security definer set search_path = public as $$
  select t.user_id, t.expires_at, t.used_at from password_reset_tokens t where t.token_hash = p_hash;
$$;

create or replace function create_reset_token(p_user uuid, p_hash text, p_expires timestamptz)
returns void language sql security definer set search_path = public as $$
  insert into password_reset_tokens(user_id, token_hash, expires_at) values (p_user, p_hash, p_expires);
$$;

create or replace function reset_password(p_hash text, p_new_hash text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  select user_id into v_user from password_reset_tokens
  where token_hash = p_hash and used_at is null and expires_at > now();
  if v_user is null then return false; end if;
  update users set password_hash = p_new_hash, updated_at = now() where id = v_user;
  update password_reset_tokens set used_at = now() where token_hash = p_hash;
  delete from sessions where user_id = v_user;
  return true;
end $$;

create or replace function create_notification(p_user uuid, p_type text, p_title text, p_body text, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into notifications(user_id, type, title, body, payload)
  values (p_user, p_type, p_title, p_body, p_payload) returning id into v_id;
  return v_id;
end $$;

-- Policy helper: drop then create keeps this file idempotent.
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

create policy users_read on users for select using (id = app_user_id() or app_is_admin());
create policy users_update on users for update using (id = app_user_id() or app_is_admin()) with check (id = app_user_id() or app_is_admin());
create policy users_insert on users for insert with check (app_is_admin() or id = app_user_id());

create policy media_read on media_assets for select using (
  owner_id = app_user_id() or app_is_admin() or exists (
    select 1 from public_profiles p
    where p.status = 'public' and (p.avatar_asset_id = media_assets.id or p.cover_asset_id = media_assets.id)
       or exists (select 1 from projects pr join project_media pm on pm.project_id = pr.id
                  where pr.profile_id = p.id and pr.visibility = 'public' and pm.asset_id = media_assets.id)
       or exists (select 1 from projects pr where pr.profile_id = p.id and pr.visibility = 'public' and pr.cover_asset_id = media_assets.id)
  )
);
create policy media_insert on media_assets for insert with check (owner_id = app_user_id() or app_is_admin());
create policy media_update on media_assets for update using (owner_id = app_user_id() or app_is_admin());
create policy media_delete on media_assets for delete using (owner_id = app_user_id() or app_is_admin());

create policy sessions_all on sessions for all using (user_id = app_user_id() or app_is_admin()) with check (user_id = app_user_id() or app_is_admin());
create policy reset_all on password_reset_tokens for all using (user_id = app_user_id() or app_is_admin()) with check (user_id = app_user_id() or app_is_admin());

create policy profiles_read on public_profiles for select using (status = 'public' or owner_id = app_user_id() or app_is_admin());
create policy profiles_insert on public_profiles for insert with check (owner_id = app_user_id() or app_is_admin());
create policy profiles_update on public_profiles for update using (owner_id = app_user_id() or app_is_admin()) with check (owner_id = app_user_id() or app_is_admin());
create policy profiles_delete on public_profiles for delete using (owner_id = app_user_id() or app_is_admin());

create policy members_read on profile_members for select using (
  app_is_admin() or exists (select 1 from public_profiles p where p.id = profile_id and (p.status = 'public' or p.owner_id = app_user_id()))
);
create policy members_write on profile_members for all using (app_owns_profile(profile_id) or app_is_admin()) with check (app_owns_profile(profile_id) or app_is_admin());

create policy projects_read on projects for select using (
  visibility = 'public' and exists (select 1 from public_profiles p where p.id = profile_id and p.status = 'public')
  or app_owns_profile(profile_id) or app_is_admin()
);
create policy projects_write on projects for all using (app_owns_profile(profile_id) or app_is_admin()) with check (app_owns_profile(profile_id) or app_is_admin());

create policy project_media_read on project_media for select using (
  exists (
    select 1 from projects pr join public_profiles p on p.id = pr.profile_id
    where pr.id = project_id and ((pr.visibility = 'public' and p.status = 'public') or p.owner_id = app_user_id())
  ) or app_is_admin()
);
create policy project_media_write on project_media for all using (
  exists (select 1 from projects pr where pr.id = project_id and app_owns_profile(pr.profile_id)) or app_is_admin()
) with check (
  exists (select 1 from projects pr where pr.id = project_id and app_owns_profile(pr.profile_id)) or app_is_admin()
);

create policy comments_read on comments for select using (
  (status = 'visible' and exists (select 1 from public_profiles p where p.id = profile_id and p.status = 'public'))
  or user_id = app_user_id() or app_owns_profile(profile_id) or app_is_admin()
);
create policy comments_insert on comments for insert with check (user_id = app_user_id() and status = 'visible');
create policy comments_update on comments for update using (user_id = app_user_id() or app_is_admin());
create policy comments_delete on comments for delete using (user_id = app_user_id() or app_is_admin());

create policy reactions_all on comment_reactions for all using (user_id = app_user_id() or app_is_admin()) with check (user_id = app_user_id());
create policy notifications_all on notifications for all using (user_id = app_user_id() or app_is_admin()) with check (user_id = app_user_id() or app_is_admin());
create policy favorites_all on favorites for all using (user_id = app_user_id() or app_is_admin()) with check (user_id = app_user_id());
create policy reports_insert on reports for insert with check (reporter_id = app_user_id());
create policy reports_read on reports for select using (reporter_id = app_user_id() or app_is_admin());
create policy reports_update on reports for update using (app_is_admin());
create policy audit_read on audit_log for select using (app_is_admin());
create policy audit_insert on audit_log for insert with check (app_is_admin() or actor_id = app_user_id());

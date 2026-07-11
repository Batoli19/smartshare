-- ============================================================
-- SmartShare — Supabase schema (v2)
-- Run this whole file in the Supabase SQL editor of a fresh project,
-- then create a PRIVATE storage bucket named `room-files`.
-- ============================================================

-- ---- profiles (mirrors auth.users) --------------------------
create table if not exists profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null,
  email       text not null unique,
  role        text not null default 'viewer' check (role in ('admin', 'contributor', 'viewer')),
  title       text default '',
  status      text not null default 'active' check (status in ('active', 'pending', 'suspended')),
  created_at  timestamptz not null default now(),
  last_active timestamptz
);

-- ---- org-wide settings (single row, id = 1) ------------------
create table if not exists org_settings (
  id                   int primary key default 1 check (id = 1),
  org_name             text not null default 'SmartShare',
  require_approval     boolean not null default true,
  session_timeout_mins int not null default 60,
  watermark_default    boolean not null default true,
  email_notifications  boolean not null default true,
  password_min_length  int not null default 8
);
insert into org_settings (id) values (1) on conflict do nothing;

-- ---- data rooms ------------------------------------------------
create table if not exists rooms (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  description    text default '',
  color          text default '#3d66e6',
  created_at     timestamptz not null default now(),
  created_by     uuid references profiles (id),
  archived       boolean not null default false,
  watermark      boolean not null default true,
  allow_download boolean not null default true,
  expires_at     timestamptz
);

create table if not exists room_members (
  room_id      uuid not null references rooms (id) on delete cascade,
  user_id      uuid not null references profiles (id) on delete cascade,
  can_view     boolean not null default true,
  can_download boolean not null default false,
  can_upload   boolean not null default false,
  primary key (room_id, user_id)
);

-- ---- documents & folders ----------------------------------------
create table if not exists items (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid not null references rooms (id) on delete cascade,
  parent_id    uuid references items (id) on delete cascade,
  type         text not null check (type in ('file', 'folder')),
  name         text not null,
  mime         text,
  size         bigint,
  storage_path text,
  created_at   timestamptz not null default now(),
  uploaded_by  uuid references profiles (id),
  views        int not null default 0,
  downloads    int not null default 0
);
create index if not exists items_room_parent on items (room_id, parent_id);

-- ---- collaboration -------------------------------------------------
create table if not exists comments (
  id        uuid primary key default gen_random_uuid(),
  item_id   uuid not null references items (id) on delete cascade,
  room_id   uuid not null references rooms (id) on delete cascade,
  user_id   uuid references profiles (id),
  user_name text not null,
  text      text not null,
  ts        timestamptz not null default now()
);
create index if not exists comments_item on comments (item_id);

create table if not exists questions (
  id        uuid primary key default gen_random_uuid(),
  room_id   uuid not null references rooms (id) on delete cascade,
  user_id   uuid references profiles (id),
  user_name text not null,
  text      text not null,
  ts        timestamptz not null default now(),
  status    text not null default 'open' check (status in ('open', 'answered'))
);

create table if not exists answers (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions (id) on delete cascade,
  user_id     uuid references profiles (id),
  user_name   text not null,
  text        text not null,
  ts          timestamptz not null default now()
);

-- ---- secure share links -----------------------------------------------
create table if not exists shares (
  id              uuid primary key default gen_random_uuid(),
  item_id         uuid not null references items (id) on delete cascade,
  room_id         uuid not null references rooms (id) on delete cascade,
  created_by      uuid references profiles (id),
  created_by_name text not null,
  token           text not null unique,
  expires_at      timestamptz,
  allow_download  boolean not null default false,
  revoked         boolean not null default false,
  views           int not null default 0,
  created_at      timestamptz not null default now()
);

-- ---- integrations (simulated providers, persisted state) ---------------
create table if not exists integrations (
  provider     text primary key check (provider in ('email', 'office365', 'docusign')),
  connected    boolean not null default false,
  connected_by text,
  connected_at timestamptz,
  config       jsonb not null default '{}'::jsonb
);
insert into integrations (provider) values ('email'), ('office365'), ('docusign')
on conflict do nothing;

create table if not exists envelopes (
  id           uuid primary key default gen_random_uuid(),
  item_id      uuid references items (id) on delete set null,
  item_name    text not null,
  room_id      uuid references rooms (id) on delete set null,
  recipient    text not null,
  status       text not null default 'sent' check (status in ('sent', 'completed')),
  sent_by      text not null,
  sent_at      timestamptz not null default now(),
  completed_at timestamptz
);

-- ---- audit trail -----------------------------------------------------------
create table if not exists audit_log (
  id        uuid primary key default gen_random_uuid(),
  ts        timestamptz not null default now(),
  user_id   uuid,
  user_name text not null,
  action    text not null,
  room_id   uuid,
  detail    text
);
create index if not exists audit_ts on audit_log (ts desc);

-- ---- counters ----------------------------------------------------------------
create or replace function increment_views (item_id uuid) returns void as $$
  update items set views = views + 1 where id = item_id;
$$ language sql security definer;

create or replace function increment_downloads (item_id uuid) returns void as $$
  update items set downloads = downloads + 1 where id = item_id;
$$ language sql security definer;

create or replace function increment_share_views (share_id uuid) returns void as $$
  update shares set views = views + 1 where id = share_id;
$$ language sql security definer;

-- ---- new-user trigger: create a profile on sign-up ------------------------------
-- Status honours org_settings.require_approval. The very first user to
-- register becomes an active administrator (bootstrap), since a fresh
-- database has no admin to approve anyone.
create or replace function handle_new_user () returns trigger as $$
declare
  needs_approval boolean;
  is_first boolean;
begin
  select require_approval into needs_approval from org_settings where id = 1;
  select count(*) = 0 into is_first from profiles;
  insert into profiles (id, name, email, title, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'title', ''),
    case when is_first then 'admin' else 'viewer' end,
    case when is_first or not needs_approval then 'active' else 'pending' end
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user ();

-- ---- row-level security ------------------------------------------------------------
alter table profiles     enable row level security;
alter table org_settings enable row level security;
alter table rooms        enable row level security;
alter table room_members enable row level security;
alter table items        enable row level security;
alter table comments     enable row level security;
alter table questions    enable row level security;
alter table answers      enable row level security;
alter table shares       enable row level security;
alter table integrations enable row level security;
alter table envelopes    enable row level security;
alter table audit_log    enable row level security;

create or replace function is_admin () returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$ language sql security definer;

create or replace function is_room_member (rid uuid) returns boolean as $$
  select exists (select 1 from room_members where room_id = rid and user_id = auth.uid());
$$ language sql security definer;

-- profiles: everyone signed in can read; self or admin can update
create policy profiles_read  on profiles for select using (auth.uid() is not null);
create policy profiles_update on profiles for update using (auth.uid() = id or is_admin());

-- org settings: read for all signed in, write for admins
create policy settings_read  on org_settings for select using (auth.uid() is not null);
create policy settings_write on org_settings for update using (is_admin());

-- rooms: members or admins read; admins write
create policy rooms_read   on rooms for select using (is_admin() or is_room_member(id));
create policy rooms_insert on rooms for insert with check (is_admin());
create policy rooms_update on rooms for update using (is_admin());
create policy rooms_delete on rooms for delete using (is_admin());

-- room members: room members can see the roster; admins manage it
create policy members_read   on room_members for select using (is_admin() or is_room_member(room_id));
create policy members_write  on room_members for insert with check (is_admin());
create policy members_update on room_members for update using (is_admin());
create policy members_delete on room_members for delete using (is_admin());

-- items: room members read; uploaders with rights write (enforced app-side too)
create policy items_read   on items for select using (is_admin() or is_room_member(room_id));
create policy items_insert on items for insert with check (is_admin() or is_room_member(room_id));
create policy items_update on items for update using (is_admin() or is_room_member(room_id));
create policy items_delete on items for delete using (is_admin() or uploaded_by = auth.uid());

-- collaboration: room members
create policy comments_read   on comments for select using (is_admin() or is_room_member(room_id));
create policy comments_insert on comments for insert with check (is_admin() or is_room_member(room_id));
create policy comments_delete on comments for delete using (is_admin() or user_id = auth.uid());

create policy questions_read   on questions for select using (is_admin() or is_room_member(room_id));
create policy questions_insert on questions for insert with check (is_admin() or is_room_member(room_id));
create policy questions_update on questions for update using (is_admin() or is_room_member(room_id));

create policy answers_read   on answers for select using (auth.uid() is not null);
create policy answers_insert on answers for insert with check (auth.uid() is not null);

-- shares: room members create/manage; anonymous token resolution runs
-- through the resolve_share() security-definer RPC below
create policy shares_read   on shares for select using (is_admin() or is_room_member(room_id));
create policy shares_insert on shares for insert with check (is_admin() or is_room_member(room_id));
create policy shares_update on shares for update using (is_admin() or created_by = auth.uid());

-- ---- anonymous share-link resolution ------------------------------------
-- Visitors with a share link have no session; this definer RPC exposes
-- exactly one share (with its item + room) per valid token, nothing more.
create or replace function resolve_share (share_token text) returns json as $$
  select json_build_object(
    'share', json_build_object(
      'id', s.id, 'item_id', s.item_id, 'room_id', s.room_id,
      'created_by', s.created_by, 'created_by_name', s.created_by_name,
      'token', s.token, 'expires_at', s.expires_at,
      'allow_download', s.allow_download, 'revoked', s.revoked,
      'views', s.views, 'created_at', s.created_at
    ),
    'item', json_build_object(
      'id', i.id, 'room_id', i.room_id, 'type', i.type, 'name', i.name,
      'mime', i.mime, 'size', i.size, 'storage_path', i.storage_path,
      'created_at', i.created_at, 'views', i.views, 'downloads', i.downloads
    ),
    'room', json_build_object('id', r.id, 'name', r.name, 'watermark', r.watermark)
  )
  from shares s
  join items i on i.id = s.item_id
  join rooms r on r.id = s.room_id
  where s.token = share_token
    and not s.revoked
    and (s.expires_at is null or s.expires_at > now());
$$ language sql security definer;

-- Storage: let holders of an ACTIVE share sign URLs for exactly that object.
create policy "shared objects readable via active share"
on storage.objects for select
using (
  bucket_id = 'room-files'
  and exists (
    select 1
    from public.shares s
    join public.items i on i.id = s.item_id
    where i.storage_path = name
      and not s.revoked
      and (s.expires_at is null or s.expires_at > now())
  )
);

-- integrations & envelopes: admins
create policy integrations_read  on integrations for select using (auth.uid() is not null);
create policy integrations_write on integrations for update using (is_admin());
create policy envelopes_read   on envelopes for select using (auth.uid() is not null);
create policy envelopes_insert on envelopes for insert with check (auth.uid() is not null);
create policy envelopes_update on envelopes for update using (is_admin());

-- audit: everyone signed in can append; only admins read
create policy audit_insert on audit_log for insert with check (true);
create policy audit_read   on audit_log for select using (is_admin());

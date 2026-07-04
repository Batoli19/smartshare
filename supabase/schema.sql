-- SmartShare — Supabase schema
-- Run this in the Supabase SQL editor of a fresh project, then create a
-- PRIVATE storage bucket named "room-files".
-- See docs/02-architecture-handoff.md for the full setup walkthrough.

-- Profiles: one row per auth user (linked by id).
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'viewer' check (role in ('admin', 'contributor', 'viewer')),
  created_at timestamptz not null default now(),
  last_active timestamptz
);

create table rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  color text default '#1A3A6B',
  created_at timestamptz not null default now(),
  created_by uuid references profiles (id)
);

create table room_members (
  room_id uuid references rooms (id) on delete cascade,
  user_id uuid references profiles (id) on delete cascade,
  can_view boolean not null default true,
  can_download boolean not null default false,
  can_upload boolean not null default false,
  primary key (room_id, user_id)
);

create table items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  parent_id uuid references items (id) on delete cascade,
  type text not null check (type in ('folder', 'file')),
  name text not null,
  mime text,
  size bigint,
  storage_path text,
  uploaded_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  views integer not null default 0,
  downloads integer not null default 0
);

create table audit_log (
  id uuid primary key default gen_random_uuid(),
  ts timestamptz not null default now(),
  user_id uuid references profiles (id),
  user_name text,
  action text not null,
  room_id uuid references rooms (id) on delete set null,
  detail text
);

create index audit_log_ts_idx on audit_log (ts desc);
create index items_room_parent_idx on items (room_id, parent_id);

-- Atomic counters used by the app
create or replace function increment_views (item_id uuid)
returns void language sql as $$
  update items set views = views + 1 where id = item_id;
$$;

create or replace function increment_downloads (item_id uuid)
returns void language sql as $$
  update items set downloads = downloads + 1 where id = item_id;
$$;

-- -------- Row Level Security --------
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_members enable row level security;
alter table items enable row level security;
alter table audit_log enable row level security;

create or replace function is_admin ()
returns boolean language sql stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function is_room_member (r uuid)
returns boolean language sql stable as $$
  select exists (select 1 from room_members where room_id = r and user_id = auth.uid() and can_view);
$$;

-- Profiles: everyone signed in can read; only admins change roles.
create policy "profiles readable" on profiles for select to authenticated using (true);
create policy "profiles self update" on profiles for update to authenticated
  using (id = auth.uid() or is_admin());

-- Rooms: members (or admins) can see; admins manage.
create policy "rooms visible to members" on rooms for select to authenticated
  using (is_admin() or is_room_member(id));
create policy "rooms managed by admins" on rooms for all to authenticated
  using (is_admin()) with check (is_admin());

-- Membership: visible to the member and admins; managed by admins.
create policy "members see own membership" on room_members for select to authenticated
  using (user_id = auth.uid() or is_admin());
create policy "membership managed by admins" on room_members for all to authenticated
  using (is_admin()) with check (is_admin());

-- Items: members with view rights can list; uploaders need upload rights.
create policy "items visible to members" on items for select to authenticated
  using (is_admin() or is_room_member(room_id));
create policy "items insert by uploaders" on items for insert to authenticated
  with check (
    is_admin() or exists (
      select 1 from room_members
      where room_id = items.room_id and user_id = auth.uid() and can_upload
    )
  );
create policy "items delete by admin or owner" on items for delete to authenticated
  using (is_admin() or uploaded_by = auth.uid());

-- Audit log: append-only for everyone signed in; readable by admins
-- (room-scoped reads for members).
create policy "audit insert" on audit_log for insert to authenticated with check (user_id = auth.uid());
create policy "audit read" on audit_log for select to authenticated
  using (is_admin() or (room_id is not null and is_room_member(room_id)));

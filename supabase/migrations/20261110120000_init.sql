-- Wishwreath initial schema. Source of truth for the design: docs/05-backend-schema.md
-- Privacy rule: the owner of an item must never be able to learn that it was bought.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- types
create type item_category as enum ('want', 'need', 'wear', 'read');
create type circle_role   as enum ('owner', 'member');
create type activity_type as enum ('member_joined', 'member_left', 'item_added', 'item_bought', 'item_unbought');
create type digest_pref   as enum ('instant', 'daily', 'off');

-- ---------------------------------------------------------------- tables
create table profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  email_pref   digest_pref not null default 'daily',
  created_at   timestamptz not null default now()
);

create table circles (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 50),
  owner_id   uuid not null references profiles (id),
  created_at timestamptz not null default now()
);
create index on circles (owner_id);

create table circle_members (
  circle_id uuid not null references circles (id) on delete cascade,
  user_id   uuid not null references profiles (id) on delete cascade,
  role      circle_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index on circle_members (user_id);
create unique index one_owner_per_circle on circle_members (circle_id) where role = 'owner';

create table circle_invites (
  id         uuid primary key default gen_random_uuid(),
  circle_id  uuid not null references circles (id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references profiles (id),
  expires_at timestamptz not null default now() + interval '7 days',
  max_uses   int not null default 20 check (max_uses between 1 and 100),
  use_count  int not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on circle_invites (circle_id);

create table items (
  id          uuid primary key default gen_random_uuid(),
  circle_id   uuid not null,
  owner_id    uuid not null,
  category    item_category not null,
  title       text not null check (char_length(title) between 1 and 120),
  note        text check (char_length(note) <= 500),
  price_cents int check (price_cents >= 0),
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  foreign key (circle_id, owner_id) references circle_members (circle_id, user_id) on delete cascade
);
create index on items (circle_id, owner_id, category, sort_order);

create table item_links (
  id       uuid primary key default gen_random_uuid(),
  item_id  uuid not null references items (id) on delete cascade,
  url      text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  label    text check (char_length(label) <= 40),
  position int not null default 0
);
create index on item_links (item_id);

-- One purchase per item. buyer_id nulls out if the buyer's account is deleted.
create table purchases (
  item_id      uuid primary key references items (id) on delete cascade,
  circle_id    uuid not null references circles (id) on delete cascade,
  buyer_id     uuid references profiles (id) on delete set null,
  buyer_name   text,
  purchased_at timestamptz not null default now()
);
create index on purchases (circle_id);

create table activity (
  id              bigint generated always as identity primary key,
  circle_id       uuid not null references circles (id) on delete cascade,
  type            activity_type not null,
  actor_id        uuid references profiles (id) on delete set null,
  subject_user_id uuid references profiles (id) on delete cascade,
  item_id         uuid,
  item_title      text,
  created_at      timestamptz not null default now()
);
create index on activity (circle_id, id desc);

create table notification_outbox (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references profiles (id) on delete cascade,
  activity_id bigint not null references activity (id) on delete cascade,
  sent_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on notification_outbox (sent_at) where sent_at is null;

-- ---------------------------------------------------------------- helper functions
create function is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from circle_members where circle_id = c and user_id = auth.uid());
$$;

create function is_owner(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from circle_members where circle_id = c and user_id = auth.uid() and role = 'owner');
$$;

create function is_verified() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((select email_confirmed_at is not null from auth.users where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------- triggers
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Member'), 50)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function enforce_max_links() returns trigger language plpgsql as $$
begin
  if (select count(*) from item_links where item_id = new.item_id) >= 5 then
    raise exception 'An item can have at most 5 links';
  end if;
  return new;
end $$;
create trigger trg_max_links before insert on item_links
  for each row execute function enforce_max_links();

create function touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger trg_items_touch before update on items
  for each row execute function touch_updated_at();

create function log_item_added() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into activity (circle_id, type, actor_id, subject_user_id, item_id, item_title)
  values (new.circle_id, 'item_added', new.owner_id, new.owner_id, new.id, new.title);
  return new;
end $$;
create trigger trg_item_added after insert on items
  for each row execute function log_item_added();

-- Skips logging when the circle or the user is being deleted (cascades), which would break foreign keys.
create function log_member_left() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from circles where id = old.circle_id)
     and exists (select 1 from profiles where id = old.user_id) then
    insert into activity (circle_id, type, actor_id, subject_user_id)
    values (old.circle_id, 'member_left', old.user_id, old.user_id);
  end if;
  return old;
end $$;
create trigger trg_member_left after delete on circle_members
  for each row execute function log_member_left();

-- ---------------------------------------------------------------- write functions
create function create_circle(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null or not is_verified() then raise exception 'not allowed'; end if;
  if (select count(*) from circles where owner_id = auth.uid()) >= 10 then
    raise exception 'circle limit reached';
  end if;
  insert into circles (name, owner_id) values (trim(p_name), auth.uid()) returning id into cid;
  insert into circle_members (circle_id, user_id, role) values (cid, auth.uid(), 'owner');
  return cid;
end $$;

-- raw_token is hashed with SHA-256 (hex) and matched against circle_invites.token_hash.
create function join_circle(raw_token text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare inv circle_invites; h text;
begin
  if auth.uid() is null or not is_verified() then raise exception 'invalid'; end if;
  h := encode(digest(raw_token, 'sha256'), 'hex');
  select * into inv from circle_invites
   where token_hash = h and revoked_at is null and expires_at > now() and use_count < max_uses
   for update;
  if not found then raise exception 'invalid'; end if;

  insert into circle_members (circle_id, user_id) values (inv.circle_id, auth.uid())
    on conflict do nothing;
  if found then
    update circle_invites set use_count = use_count + 1 where id = inv.id;
    insert into activity (circle_id, type, actor_id, subject_user_id)
    values (inv.circle_id, 'member_joined', auth.uid(), auth.uid());
  end if;
  return inv.circle_id;
end $$;

create function mark_bought(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare it items; nm text; aid bigint;
begin
  select * into it from items where id = p_item;
  if not found or not is_member(it.circle_id) or it.owner_id = auth.uid() or not is_verified() then
    raise exception 'not allowed';
  end if;
  select display_name into nm from profiles where id = auth.uid();
  insert into purchases (item_id, circle_id, buyer_id, buyer_name)
  values (p_item, it.circle_id, auth.uid(), nm);
  insert into activity (circle_id, type, actor_id, subject_user_id, item_id, item_title)
  values (it.circle_id, 'item_bought', auth.uid(), it.owner_id, p_item, it.title)
  returning id into aid;
  insert into notification_outbox (user_id, activity_id)
  select m.user_id, aid from circle_members m
  where m.circle_id = it.circle_id and m.user_id not in (it.owner_id, auth.uid());
end $$;

create function unmark_bought(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare it items;
begin
  select * into it from items where id = p_item;
  delete from purchases where item_id = p_item and buyer_id = auth.uid();
  if found then
    insert into activity (circle_id, type, actor_id, subject_user_id, item_id, item_title)
    values (it.circle_id, 'item_unbought', auth.uid(), it.owner_id, p_item, it.title);
  end if;
end $$;

-- ---------------------------------------------------------------- row level security
alter table profiles            enable row level security;
alter table circles             enable row level security;
alter table circle_members      enable row level security;
alter table circle_invites      enable row level security;
alter table items               enable row level security;
alter table item_links          enable row level security;
alter table purchases           enable row level security;
alter table activity            enable row level security;
alter table notification_outbox enable row level security;

create policy profiles_select on profiles for select using (
  id = auth.uid() or exists (
    select 1 from circle_members a join circle_members b on a.circle_id = b.circle_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_update on profiles for update using (id = auth.uid());

-- circles are created through create_circle() only (no insert policy)
create policy circles_select on circles for select using (is_member(id));
create policy circles_update on circles for update using (is_owner(id));
create policy circles_delete on circles for delete using (is_owner(id));

-- memberships are created through create_circle() / join_circle() only
create policy members_select on circle_members for select using (is_member(circle_id));
create policy members_delete on circle_members for delete using (
  role = 'member' and (user_id = auth.uid() or is_owner(circle_id)));

create policy invites_select on circle_invites for select using (is_owner(circle_id));
create policy invites_insert on circle_invites for insert
  with check (is_owner(circle_id) and created_by = auth.uid());
create policy invites_update on circle_invites for update using (is_owner(circle_id));
create policy invites_delete on circle_invites for delete using (is_owner(circle_id));

create policy items_select on items for select using (is_member(circle_id));
create policy items_insert on items for insert
  with check (owner_id = auth.uid() and is_member(circle_id) and is_verified());
create policy items_update on items for update using (owner_id = auth.uid());
create policy items_delete on items for delete using (owner_id = auth.uid());

create policy links_select on item_links for select using (
  exists (select 1 from items i where i.id = item_id and is_member(i.circle_id)));
create policy links_insert on item_links for insert with check (
  exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy links_update on item_links for update using (
  exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy links_delete on item_links for delete using (
  exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));

-- THE PRIVACY RULE: members see purchases except on their own items.
create policy purchases_select on purchases for select using (
  is_member(circle_id)
  and not exists (select 1 from items i where i.id = purchases.item_id and i.owner_id = auth.uid()));

create policy activity_select on activity for select using (
  is_member(circle_id)
  and not (type in ('item_bought', 'item_unbought') and subject_user_id = auth.uid())
  and not (type = 'item_added' and actor_id = auth.uid()));

-- notification_outbox: no policies, so no client access (service role only)

-- ---------------------------------------------------------------- privileges (least privilege)
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated;
grant select on profiles, circles, circle_members, circle_invites, items, item_links, purchases, activity
  to authenticated;
grant update (display_name, email_pref) on profiles to authenticated;
grant update (name) on circles to authenticated;
grant delete on circles to authenticated;
grant delete on circle_members to authenticated;
grant insert (circle_id, token_hash, created_by, expires_at, max_uses) on circle_invites to authenticated;
grant update (revoked_at) on circle_invites to authenticated;
grant delete on circle_invites to authenticated;
grant insert, delete on items to authenticated;
grant update (category, title, note, price_cents, sort_order) on items to authenticated;
grant insert, update, delete on item_links to authenticated;

grant execute on function
  is_member(uuid), is_owner(uuid), is_verified(),
  create_circle(text), join_circle(text), mark_bought(uuid), unmark_bought(uuid)
  to authenticated;

-- ---------------------------------------------------------------- realtime
-- Clients subscribe to INSERTs on activity only (RLS filters these). Never publish purchases.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.activity;
  end if;
end $$;

# 05 — Backend Schema (PostgreSQL / Supabase)

## 1. Entities
| Entity | Table | Purpose |
|---|---|---|
| Profile | `profiles` | Display name and prefs for each auth user (1:1 with `auth.users`) |
| Circle | `circles` | A family group |
| Membership | `circle_members` | User ↔ Circle with role (`owner` / `member`) |
| Invite | `circle_invites` | Join links (hashed token) |
| Item | `items` | A wish item, one category, owned by a member within a Circle |
| Item link | `item_links` | Up to 5 URLs per item |
| Purchase | `purchases` | "Bought" mark on an item (hidden from item owner) |
| Activity | `activity` | Feed entries; drives realtime and email |

Roles in this document match 01: **Visitor** (no DB access), **Member**, **Circle Owner**.

## 2. SQL
```sql
-- Extensions
create extension if not exists pgcrypto;

-- Enums
create type item_category as enum ('want','need','wear','read');
create type circle_role   as enum ('owner','member');
create type activity_type as enum ('member_joined','member_left','item_added','item_bought','item_unbought');
create type digest_pref   as enum ('instant','daily','off');

-- Profiles
create table profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 1 and 50),
  email_pref    digest_pref not null default 'daily',
  created_at    timestamptz not null default now()
);

-- Circles
create table circles (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 50),
  owner_id    uuid not null references profiles(id),
  created_at  timestamptz not null default now()
);
create index on circles(owner_id);

-- Memberships
create table circle_members (
  circle_id  uuid not null references circles(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  role       circle_role not null default 'member',
  joined_at  timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index on circle_members(user_id);
create unique index one_owner_per_circle on circle_members(circle_id) where role = 'owner';

-- Invites (only the hash is stored)
create table circle_invites (
  id          uuid primary key default gen_random_uuid(),
  circle_id   uuid not null references circles(id) on delete cascade,
  token_hash  text not null unique,
  created_by  uuid not null references profiles(id),
  expires_at  timestamptz not null default now() + interval '7 days',
  max_uses    int not null default 20 check (max_uses between 1 and 100),
  use_count   int not null default 0,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index on circle_invites(circle_id);

-- Items
create table items (
  id               uuid primary key default gen_random_uuid(),
  circle_id        uuid not null,
  owner_id         uuid not null,
  category         item_category not null,
  title            text not null check (char_length(title) between 1 and 120),
  note             text check (char_length(note) <= 500),
  price_cents      int check (price_cents >= 0),
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (circle_id, owner_id) references circle_members(circle_id, user_id) on delete cascade
);
create index on items(circle_id, owner_id, category, sort_order);

-- Item links (max 5 per item enforced by trigger)
create table item_links (
  id        uuid primary key default gen_random_uuid(),
  item_id   uuid not null references items(id) on delete cascade,
  url       text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  label     text check (char_length(label) <= 40),
  position  int not null default 0
);
create index on item_links(item_id);

create function enforce_max_links() returns trigger language plpgsql as $$
begin
  if (select count(*) from item_links where item_id = new.item_id) >= 5 then
    raise exception 'An item can have at most 5 links';
  end if;
  return new;
end $$;
create trigger trg_max_links before insert on item_links
  for each row execute function enforce_max_links();

-- Purchases: one per item. buyer_id nulls if the buyer's account is deleted.
create table purchases (
  item_id       uuid primary key references items(id) on delete cascade,
  circle_id     uuid not null references circles(id) on delete cascade,
  buyer_id      uuid references profiles(id) on delete set null,
  buyer_name    text,                       -- snapshot used after buyer leaves
  purchased_at  timestamptz not null default now()
);
create index on purchases(circle_id);

-- Activity feed
create table activity (
  id              bigint generated always as identity primary key,
  circle_id       uuid not null references circles(id) on delete cascade,
  type            activity_type not null,
  actor_id        uuid references profiles(id) on delete set null,
  subject_user_id uuid references profiles(id) on delete cascade, -- whose list is affected
  item_id         uuid,
  item_title      text,
  created_at      timestamptz not null default now()
);
create index on activity(circle_id, id desc);

-- Notification outbox (processed by Edge Function)
create table notification_outbox (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references profiles(id) on delete cascade,
  activity_id  bigint not null references activity(id) on delete cascade,
  sent_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on notification_outbox(sent_at) where sent_at is null;
```

### Helper functions
```sql
create function is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from circle_members where circle_id = c and user_id = auth.uid());
$$;

create function is_owner(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from circle_members where circle_id = c and user_id = auth.uid() and role = 'owner');
$$;

-- Only verified emails may use data
create function is_verified() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((select email_confirmed_at is not null from auth.users where id = auth.uid()), false);
$$;
```

### Join, leave and purchase functions (the only write paths for sensitive tables)
```sql
create function join_circle(raw_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv circle_invites; h text;
begin
  if not is_verified() then raise exception 'invalid'; end if;
  h := encode(digest(raw_token, 'sha256'), 'hex');
  select * into inv from circle_invites
   where token_hash = h and revoked_at is null and expires_at > now() and use_count < max_uses
   for update;
  if not found then raise exception 'invalid'; end if;
  insert into circle_members(circle_id, user_id) values (inv.circle_id, auth.uid())
    on conflict do nothing;
  if found then
    update circle_invites set use_count = use_count + 1 where id = inv.id;
    insert into activity(circle_id, type, actor_id, subject_user_id)
      values (inv.circle_id, 'member_joined', auth.uid(), auth.uid());
  end if;
  return inv.circle_id;
end $$;

create function mark_bought(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare it items; nm text; aid bigint;
begin
  select * into it from items where id = p_item;
  if not found or not is_member(it.circle_id) or it.owner_id = auth.uid() or not is_verified()
    then raise exception 'not allowed'; end if;
  select display_name into nm from profiles where id = auth.uid();
  insert into purchases(item_id, circle_id, buyer_id, buyer_name) values (p_item, it.circle_id, auth.uid(), nm);
  insert into activity(circle_id, type, actor_id, subject_user_id, item_id, item_title)
    values (it.circle_id, 'item_bought', auth.uid(), it.owner_id, p_item, it.title)
    returning id into aid;
  insert into notification_outbox(user_id, activity_id)
    select m.user_id, aid
    from circle_members m
    where m.circle_id = it.circle_id and m.user_id not in (it.owner_id, auth.uid());
end $$;

create function unmark_bought(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare it items;
begin
  select * into it from items where id = p_item;
  delete from purchases where item_id = p_item and buyer_id = auth.uid();
  if found then
    insert into activity(circle_id, type, actor_id, subject_user_id, item_id, item_title)
      values (it.circle_id, 'item_unbought', auth.uid(), it.owner_id, p_item, it.title);
  end if;
end $$;
```
### Feed triggers
```sql
create function log_item_added() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into activity(circle_id, type, actor_id, subject_user_id, item_id, item_title)
    values (new.circle_id, 'item_added', new.owner_id, new.owner_id, new.id, new.title);
  return new;
end $$;
create trigger trg_item_added after insert on items for each row execute function log_item_added();

create function log_member_left() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from circles where id = old.circle_id) then
    insert into activity(circle_id, type, actor_id, subject_user_id)
      values (old.circle_id, 'member_left', old.user_id, old.user_id);
  end if;
  return old;
end $$;
create trigger trg_member_left after delete on circle_members for each row execute function log_member_left();
```
Note: `circles.owner_id` has no cascade, so an Owner must transfer ownership (F16) or delete the Circle before deleting their account (F13). The account page blocks deletion with a clear message while the user still owns a Circle.

Leaving a Circle: delete the user's `circle_members` row (cascades their items and links; `purchases` on their items cascade too). Purchases the user made on others' items stay, since `buyer_name` is a snapshot and `buyer_id` is kept while the profile exists; the UI shows "a former member" when no matching membership exists.

### Row-Level Security
```sql
alter table profiles            enable row level security;
alter table circles             enable row level security;
alter table circle_members      enable row level security;
alter table circle_invites      enable row level security;
alter table items               enable row level security;
alter table item_links          enable row level security;
alter table purchases           enable row level security;
alter table activity            enable row level security;
alter table notification_outbox enable row level security;

-- profiles: see yourself and people who share a Circle with you
create policy profiles_select on profiles for select using (
  id = auth.uid() or exists (
    select 1 from circle_members a join circle_members b on a.circle_id = b.circle_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_update on profiles for update using (id = auth.uid());

-- circles
create policy circles_select on circles for select using (is_member(id));
create policy circles_insert on circles for insert with check (owner_id = auth.uid() and is_verified());
create policy circles_update on circles for update using (is_owner(id));
create policy circles_delete on circles for delete using (is_owner(id));

-- circle_members (inserts only via join_circle / create-circle function)
create policy members_select on circle_members for select using (is_member(circle_id));
create policy members_delete on circle_members for delete using (
  user_id = auth.uid() and role = 'member'          -- leave
  or (is_owner(circle_id) and role = 'member'));    -- owner removes

-- circle_invites: owner only
create policy invites_all on circle_invites for all using (is_owner(circle_id)) with check (is_owner(circle_id));

-- items
create policy items_select on items for select using (is_member(circle_id));
create policy items_insert on items for insert with check (owner_id = auth.uid() and is_member(circle_id) and is_verified());
create policy items_update on items for update using (owner_id = auth.uid());
create policy items_delete on items for delete using (owner_id = auth.uid());

-- item_links follow the parent item
create policy links_select on item_links for select using (exists (select 1 from items i where i.id = item_id and is_member(i.circle_id)));
create policy links_write  on item_links for all using (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()))
                                      with check (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));

-- purchases: members see them EXCEPT on their own items. Writes via functions only.
create policy purchases_select on purchases for select using (
  is_member(circle_id)
  and not exists (select 1 from items i where i.id = purchases.item_id and i.owner_id = auth.uid()));

-- activity: members see it EXCEPT purchase entries about their own list
create policy activity_select on activity for select using (
  is_member(circle_id)
  and not (type in ('item_bought','item_unbought') and subject_user_id = auth.uid())
  and not (type = 'item_added' and actor_id = auth.uid()));

-- outbox: no client access (service role only) -> no policies
```
Also: revoke direct `insert/update/delete` on `purchases`, `activity`, `circle_invites.use_count` from `authenticated`; grant `execute` on `join_circle`, `mark_bought`, `unmark_bought` only. Create-circle is a function `create_circle(name)` that inserts the circle and the owner membership in one transaction (same pattern, security definer).

## 3. Roles and permissions matrix
C = create, R = read, U = update, D = delete. "own" = rows belonging to the user.
| Entity | Visitor | Member | Circle Owner |
|---|---|---|---|
| profiles | none | R members of shared Circles, U own | same as Member |
| circles | none | R own Circles | R, U, D own Circle |
| circle_members | none | R same Circle; D own row (leave) | R; D any Member row |
| circle_invites | none (can only call `join_circle`) | none | C, R, U (revoke), D |
| items | none | R in Circle; C, U, D own | same as Member (owners have no extra item rights) |
| item_links | none | R in Circle; C, U, D on own items | same as Member |
| purchases | none | R **except on own items**; C/D via functions on others' items (D only own mark) | same as Member |
| activity | none | R **with exclusions above**; C by functions | same as Member |
| notification_outbox | none | none | none (service role) |

## 4. Where data lives
- All data in Supabase Postgres. Passwords and sessions live in Supabase Auth (`auth` schema), never in our tables.
- No file storage in v1 (no uploads). If product images are added later, use Supabase Storage with the same Circle-membership policy.

## 5. Retention and deletion
- **Account deletion (F13):** delete `auth.users` row, which cascades `profiles`, memberships, items, links. Purchases the user made: `buyer_id` set to null, `buyer_name` replaced with "Former member".
- **Circle deletion:** cascades members, invites, items, links, purchases, activity.
- **Expired/revoked invites:** purged 30 days after expiry.
- **Activity:** keep 12 months, then purge by scheduled job. `notification_outbox` rows purged 30 days after `sent_at`.
- **Archive (F18, later):** archiving clears `purchases` and `activity`, keeps items.

## 6. Backups
Supabase daily automated backups (7-day retention on Pro; enable Point-in-Time Recovery in production). Restore drill before launch.

## 7. Logging and audit
- Supabase Auth logs (sign-ins, resets) kept per provider default.
- App errors to Sentry with PII scrubbed.
- No logging of item titles, links or purchase details outside the database.
- Admin access to production DB limited to the project owner, with MFA.

## 8. Field validation summary
Title ≤ 120; note ≤ 500; link URL ≤ 2000 http(s) only; label ≤ 40; Circle name 2–50; display name 1–50; ≤ 5 links per item; ≤ 10 owned Circles per user (enforced in `create_circle`).

-- Join a Circle by typing an 8-digit code instead of opening a link.
--
-- Each invite can now carry a short code as well as its link. Eight digits is guessable in
-- principle (100 million possibilities), so guessing is limited: each person gets 10 wrong
-- tries an hour, a code expires like its link does, and only signed-in, email-verified people
-- can try at all.

alter table circle_invites add column code text;
alter table circle_invites
  add constraint circle_invites_code_format check (code ~ '^[0-9]{8}$');
create unique index circle_invites_code_key on circle_invites (code) where code is not null;

-- Owners may set the code when they make an invite (the other invite columns stay locked).
grant insert (code) on circle_invites to authenticated;

-- Wrong guesses, kept for an hour to enforce the limit. No client can read or write this.
create table join_attempts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references profiles (id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index on join_attempts (user_id, attempted_at);
alter table join_attempts enable row level security;
revoke all on join_attempts from anon, authenticated;

-- Returns a status instead of raising an error for a wrong code, so that the failed attempt
-- is saved (an error would roll it back and the limit would never trigger).
--   'ok'       joined, or already a member
--   'invalid'  no such code, or it is expired, revoked or used up
--   'too_many' ten wrong tries in the last hour
create function join_circle_by_code(p_code text)
returns table (out_status text, out_circle uuid)
language plpgsql security definer set search_path = public as $$
declare
  inv circle_invites;
  cleaned text;
  recent int;
begin
  if auth.uid() is null or not is_verified() then raise exception 'not allowed'; end if;

  delete from join_attempts where attempted_at < now() - interval '1 day';
  select count(*) into recent
    from join_attempts
   where user_id = auth.uid() and attempted_at > now() - interval '1 hour';
  if recent >= 10 then
    return query select 'too_many'::text, null::uuid;
    return;
  end if;

  cleaned := regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g');
  select * into inv from circle_invites
   where code = cleaned
     and revoked_at is null
     and expires_at > now()
     and use_count < max_uses
   for update;

  if not found then
    insert into join_attempts (user_id) values (auth.uid());
    return query select 'invalid'::text, null::uuid;
    return;
  end if;

  insert into circle_members (circle_id, user_id) values (inv.circle_id, auth.uid())
    on conflict do nothing;
  if found then
    update circle_invites set use_count = use_count + 1 where id = inv.id;
    insert into activity (circle_id, type, actor_id, subject_user_id)
    values (inv.circle_id, 'member_joined', auth.uid(), auth.uid());
  end if;

  return query select 'ok'::text, inv.circle_id;
end $$;

revoke all on function join_circle_by_code(text) from public, anon, authenticated;
grant execute on function join_circle_by_code(text) to authenticated;

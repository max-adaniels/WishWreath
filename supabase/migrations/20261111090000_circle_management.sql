-- Phase 3: ownership transfer (F16) and the public invite preview used by /join/[token] (F5).

alter type activity_type add value if not exists 'ownership_transferred';

-- Bug found while testing account deletion: a user who had created an invite link could not be
-- deleted, because the link still pointed at them. Keep the link and blank the creator instead.
alter table circle_invites alter column created_by drop not null;
alter table circle_invites drop constraint circle_invites_created_by_fkey;
alter table circle_invites
  add constraint circle_invites_created_by_fkey
  foreign key (created_by) references profiles (id) on delete set null;

-- Hands the circle to another existing member. The caller becomes a normal member.
create function transfer_ownership(p_circle uuid, p_new_owner uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner(p_circle) or not is_verified() then raise exception 'not allowed'; end if;
  if p_new_owner = auth.uid() or not exists (
    select 1 from circle_members
    where circle_id = p_circle and user_id = p_new_owner and role = 'member'
  ) then
    raise exception 'not allowed';
  end if;

  -- The unique "one owner per circle" index means the old owner must be demoted first.
  update circle_members set role = 'member' where circle_id = p_circle and user_id = auth.uid();
  update circle_members set role = 'owner' where circle_id = p_circle and user_id = p_new_owner;
  update circles set owner_id = p_new_owner where id = p_circle;

  insert into activity (circle_id, type, actor_id, subject_user_id)
  values (p_circle, 'ownership_transferred', auth.uid(), p_new_owner);
end $$;

-- Lets the join page show "Join {Circle}, run by {Owner}" to someone holding a valid link,
-- before they sign in. Returns nothing for unknown, expired, revoked or used-up links.
create function invite_preview(raw_token text)
returns table (circle_id uuid, circle_name text, owner_name text)
language sql stable security definer set search_path = public, extensions as $$
  select c.id, c.name, p.display_name
  from circle_invites i
  join circles c on c.id = i.circle_id
  join profiles p on p.id = c.owner_id
  where i.token_hash = encode(digest(raw_token, 'sha256'), 'hex')
    and i.revoked_at is null
    and i.expires_at > now()
    and i.use_count < i.max_uses;
$$;

revoke all on function transfer_ownership(uuid, uuid) from public, anon, authenticated;
revoke all on function invite_preview(text) from public, anon, authenticated;
grant execute on function transfer_ownership(uuid, uuid) to authenticated;
grant execute on function invite_preview(text) to anon, authenticated;

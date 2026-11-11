-- Phase 6: two-factor sign-in (optional, authenticator app).
--
-- Hiding pages is not enough: the browser holds a session after the PASSWORD step, before the
-- code is entered, and could call the database directly. So the database itself refuses everything
-- for a person who has turned two-factor on, unless this session has completed the second step
-- (aal2). People who have not turned it on are not affected at all.

create function aal_ok() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
         where f.user_id = auth.uid() and f.status = 'verified'
      );
$$;
revoke all on function aal_ok() from public, anon, authenticated;
grant execute on function aal_ok() to authenticated;

-- Every function that checks "is this a verified, signed-in person" now also checks the second step.
-- That covers create_circle, join_circle, join_circle_by_code, mark_bought, transfer_ownership
-- and the items insert rule.
create or replace function is_verified() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select aal_ok()
     and coalesce((select email_confirmed_at is not null from auth.users where id = auth.uid()), false);
$$;

-- unmark_bought did not use is_verified(), so it gets the check directly.
create or replace function unmark_bought(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare it items;
begin
  if not aal_ok() then raise exception 'not allowed'; end if;
  select * into it from items where id = p_item;
  delete from purchases where item_id = p_item and buyer_id = auth.uid();
  if found then
    delete from notification_outbox o
      using activity a
     where o.activity_id = a.id
       and a.item_id = p_item
       and a.type = 'item_bought'
       and o.sent_at is null;

    insert into activity (circle_id, type, actor_id, subject_user_id, item_id, item_title)
    values (it.circle_id, 'item_unbought', auth.uid(), it.owner_id, p_item, it.title);
  end if;
end $$;

-- A restrictive policy is ANDed with every other policy on the table, so it can only narrow access.
create policy mfa_gate on profiles        as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on circles         as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on circle_members  as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on circle_invites  as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on items           as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on item_links      as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on purchases       as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));
create policy mfa_gate on activity        as restrictive for all to authenticated using ((select aal_ok())) with check ((select aal_ok()));

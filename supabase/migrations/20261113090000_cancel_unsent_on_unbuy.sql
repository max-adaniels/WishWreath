-- Phase 5: if someone undoes a purchase, emails that were queued but not yet sent about it
-- are cancelled, so nobody is told an item is bought when it is available again.
-- Same behaviour as before otherwise (see 20261110120000_init.sql).

create or replace function unmark_bought(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare it items;
begin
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

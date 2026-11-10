-- Phase 4: save a wish item and its links in one step (F7, F8).
--
-- Runs as the signed-in user (security invoker, the default), so the row-level security
-- policies on items and item_links still decide who may do what. Doing it in one function
-- means an item is never saved without its links, and a rejected link (for example a sixth
-- one) undoes the whole save.

create function save_wish(
  p_circle      uuid,
  p_item        uuid,          -- null to create, an existing item id to edit
  p_category    item_category,
  p_title       text,
  p_note        text,
  p_price_cents int,
  p_links       jsonb          -- [{"url": "...", "label": "..."}, ...]
) returns uuid
language plpgsql set search_path = public as $$
declare
  v_id uuid;
  l jsonb;
  pos int := 0;
begin
  if auth.uid() is null then raise exception 'not allowed'; end if;

  if p_item is null then
    insert into items (circle_id, owner_id, category, title, note, price_cents)
    values (p_circle, auth.uid(), p_category, trim(p_title), nullif(trim(p_note), ''), p_price_cents)
    returning id into v_id;
  else
    update items
       set category = p_category,
           title = trim(p_title),
           note = nullif(trim(p_note), ''),
           price_cents = p_price_cents
     where id = p_item and circle_id = p_circle
    returning id into v_id;
    -- Row-level security hides other people's items, so "not found" also covers "not yours".
    if v_id is null then raise exception 'not allowed'; end if;
    delete from item_links where item_id = v_id;
  end if;

  for l in select * from jsonb_array_elements(coalesce(p_links, '[]'::jsonb)) loop
    insert into item_links (item_id, url, label, position)
    values (v_id, trim(l ->> 'url'), nullif(trim(l ->> 'label'), ''), pos);
    pos := pos + 1;
  end loop;

  return v_id;
end $$;

revoke all on function save_wish(uuid, uuid, item_category, text, text, int, jsonb)
  from public, anon, authenticated;
grant execute on function save_wish(uuid, uuid, item_category, text, text, int, jsonb)
  to authenticated;

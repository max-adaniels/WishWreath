-- Phase 6: when an account is deleted, the purchases it made stay (so the gift still shows as
-- taken) but no longer carry the person's name. The buyer_id link is already cleared by the
-- foreign key (on delete set null); this clears the name snapshot kept for display.

create function anonymise_buyer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update purchases set buyer_name = null where buyer_id = old.id;
  return old;
end $$;

create trigger trg_anonymise_buyer before delete on profiles
  for each row execute function anonymise_buyer();

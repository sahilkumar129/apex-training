-- One table for every kind of record. The app validates the content; the
-- database guarantees ownership, order and "the newest edit wins".
create sequence public.records_seq;

create table public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind ~ '^[a-z]{1,20}$'),
  id text not null check (char_length(id) between 1 and 200),
  data jsonb not null,
  -- Time of the edit on the device, in milliseconds.
  updated_at bigint not null,
  -- Deleted records stay as markers, so other devices learn about the deletion.
  deleted boolean not null default false,
  -- Order in which the server accepted the change. Devices pull "everything after n".
  seq bigint not null default 0,
  primary key (user_id, kind, id)
);

create index records_user_seq_idx on public.records (user_id, seq);

create function public.records_accept()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- One writer at a time per person: numbers become visible in order, so a device
  -- that has read up to n can never miss a change below n.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if tg_op = 'UPDATE' and new.updated_at <= old.updated_at then
    return null; -- an older edit never replaces a newer one
  end if;
  new.seq := nextval('public.records_seq');
  return new;
end;
$$;

create trigger records_accept
  before insert or update on public.records
  for each row execute function public.records_accept();

alter table public.records enable row level security;

create policy records_self on public.records
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;
grant all on public.records to service_role;
grant usage on sequence public.records_seq to authenticated, service_role;

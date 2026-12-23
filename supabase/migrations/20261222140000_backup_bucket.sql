-- Private storage for the weekly backup files. There are no storage policies,
-- so only the backup job's service role can read or write them.
insert into storage.buckets (id, name, public)
values ('backups', 'backups', false)
on conflict (id) do update set public = false;

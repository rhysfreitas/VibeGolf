-- Reviews pull the play data with a review key (tools/tuning/pull.mjs): pull_play_records() returns records changed
-- after a time, a page at a time, to a caller holding a key whose sha-256 is in review_keys. The key itself is kept
-- out of the repo (the project's claude/play-data-server.md); adding one is the owner's job:
--   insert into public.review_keys (key_hash, note) values (encode(sha256(convert_to('<key>', 'utf8')), 'hex'), 'reviews');
-- Owner access (the Supabase connector, the dashboard) reads the table directly and needs no key.

create table if not exists public.review_keys (
  key_hash   text primary key,
  note       text,
  created_at timestamptz not null default now()
);
alter table public.review_keys enable row level security;
revoke all on table public.review_keys from anon, authenticated;

create or replace function public.pull_play_records(review_key text, after timestamptz default '-infinity', max_rows integer default 1000)
returns setof jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if review_key is null or not exists (select 1 from public.review_keys k where k.key_hash = encode(sha256(convert_to(review_key, 'utf8')), 'hex')) then
    raise exception 'not allowed';
  end if;
  return query
    select jsonb_build_object('device', p.device, 'updated_at', p.updated_at, 'record', p.record)
    from public.play_records p
    where p.updated_at > after
    order by p.updated_at
    limit least(greatest(max_rows, 1), 5000);
end;
$$;

revoke all on function public.pull_play_records(text, timestamptz, integer) from public;
grant execute on function public.pull_play_records(text, timestamptz, integer) to anon, authenticated;

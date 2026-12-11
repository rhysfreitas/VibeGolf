-- Play data on the server (the project's claude/brief-play-data.md; the Supabase sink, src/telemetry/supabase.js).
-- One table of records exactly as the device keeps them (shots, putts, round and hole records), keyed by the device
-- and the record's id, so a record sent again after it changed (a shot whose game outcome joined it) replaces itself.
--
-- Nobody outside reads or writes the table directly: row level security is on with no policies, and the anon and
-- authenticated roles hold no privileges on it. The game adds records only through add_play_records(), which takes
-- one batch from one device, checks every record's shape and size, leaves out simulated ones (live: false), and
-- updates a record only from the device that first sent it. Reviews read it with the owner's access (the Supabase
-- connector or the dashboard), never from the game.

create table if not exists public.play_records (
  device      text        not null,                 -- the device id (d-xxxxxxxx), constant across profiles
  id          text        not null,                 -- the record's id on that device
  player      text,                                 -- the profile (the device id until profiles exist)
  guest       boolean     not null default false,
  kind        text        not null default 'shot',  -- shot | putt | round | hole
  mode        text,                                 -- range | coach | course | game | putt | short
  game        text,                                 -- a mini game's id
  course      text,                                 -- a course's id
  build       text,                                 -- the code fingerprint
  tune        integer,                              -- the game's or course's tuning version
  t           timestamptz,                          -- when it happened, by the device's clock
  record      jsonb       not null,                 -- the whole record
  received_at timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (device, id)
);
create index if not exists play_records_game_t   on public.play_records (game, t);
create index if not exists play_records_course_t on public.play_records (course, t);
create index if not exists play_records_player_t on public.play_records (player, t);

alter table public.play_records enable row level security;
revoke all on table public.play_records from anon, authenticated;

create or replace function public.add_play_records(device text, records jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  r jsonb;
  n integer := 0;
begin
  if add_play_records.device is null or add_play_records.device !~ '^d-[a-z0-9]{6,16}$' then raise exception 'bad device id'; end if;
  if records is null or jsonb_typeof(records) <> 'array' or jsonb_array_length(records) > 200 then raise exception 'bad batch'; end if;
  for r in select value from jsonb_array_elements(records) loop
    continue when jsonb_typeof(r) <> 'object'
      or coalesce(r->>'id', '') = '' or length(r->>'id') > 80
      or coalesce(r->>'live', 'true') = 'false'
      or pg_column_size(r) > 32768;
    insert into public.play_records as p (device, id, player, guest, kind, mode, game, course, build, tune, t, record)
    values (
      add_play_records.device,
      r->>'id',
      left(r->>'player', 40),
      coalesce(r->>'guest', 'false') = 'true',
      left(coalesce(r->>'kind', 'shot'), 12),
      left(r->>'mode', 12),
      left(coalesce(r#>>'{game,game}', case when jsonb_typeof(r->'game') = 'string' then r->>'game' end), 40),
      left(coalesce(r#>>'{course,course}', case when jsonb_typeof(r->'course') = 'string' then r->>'course' end), 40),
      left(r->>'build', 16),
      case when (r->>'tune') ~ '^[0-9]{1,6}$' then (r->>'tune')::integer end,
      case when (r->>'t') ~ '^[0-9]{10,14}$' then to_timestamp((r->>'t')::bigint / 1000.0) end,
      r
    )
    on conflict (device, id) do update set
      record = excluded.record, player = excluded.player, guest = excluded.guest, kind = excluded.kind, mode = excluded.mode,
      game = excluded.game, course = excluded.course, build = excluded.build, tune = excluded.tune, t = excluded.t, updated_at = now();
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke all on function public.add_play_records(text, jsonb) from public;
grant execute on function public.add_play_records(text, jsonb) to anon, authenticated;

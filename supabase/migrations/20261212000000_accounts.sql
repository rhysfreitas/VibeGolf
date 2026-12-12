-- Accounts and sync, stage 2 of the profiles plan (the project's claude/brief-profiles-stage2.md; Rhys's picks of
-- 11 December 2026). Sign-in is Supabase Auth's emailed 6-digit code; an account is a household that holds players.
--
--   players          an account's players (read through sync_players), mirrored from each device's household (src/sync.js). The id is the UUID
--                    the device made, unchanged. Only name, level, hand, shot view, tees, bag and share are stored:
--                    no email, no birth date (children's profiles are name, level, hand and bag only).
--   play_records     gains `account` (who owns the row) and `share` (the player's Share play data, for the owner's
--                    reviews). A signed-in account reads its own records (that's how another device gets them).
--   add_play_records now needs sign-in, stamps the account, and takes a record only when its player is one of the
--                    account's players or it is a guest record; others are skipped (not an error, so a device's
--                    queue never jams on a record that isn't this account's).
--   claim_device     on a device's first sign-in, its rows sent before accounts (no account yet) become the
--                    account's. The trust relied on: device ids are random and never shown, so only the device
--                    knows its own; and only rows nobody owns can be claimed.
--   merge_players    one of the account's players into another (by hand, on the Profile tab: never automatic).
--   offer_player / accept_player
--                    moving a player out to their own account takes both sides: the giving account makes a one-time
--                    offer for one player (only its sha-256 is kept, for 15 minutes); the new account accepts with
--                    the secret. Rhys's pick (11 December 2026): the player's shots and putts move; their hole and
--                    round records are copied to the new account and the originals stay, so the giving account's
--                    scorecards keep them; their name stays readable there through former_players.
--   delete_my_data   removes the caller's players, records, offers and their sign-in.
--   owners           accounts that may read every sharing player's records for play-data reviews (Rhys's).
--   ping             a harmless call for the daily keep-alive (.github/workflows/keepalive.yml), so the free project
--                    never pauses (a paused project would block sign-ins).

-- players --------------------------------------------------------------------------------------------------------
create table if not exists public.players (
  id          uuid        primary key,
  account     uuid        not null references auth.users (id) on delete cascade,
  name        text        not null check (char_length(name) between 1 and 14),
  level       text        not null check (level in ('junior', 'short', 'average', 'long', 'tour')),
  lefty       boolean     not null default false,
  pics_detail boolean     not null default false,
  tees        text        not null default 'suggested' check (tees ~ '^(suggested|[0-5])$'),
  bag         jsonb       not null default '[]' check (jsonb_typeof(bag) = 'array' and jsonb_array_length(bag) <= 14),
  share       boolean     not null default true,
  created     timestamptz not null default now(),
  updated     timestamptz not null default now(),
  deleted     boolean     not null default false
);
create index if not exists players_account on public.players (account);
alter table public.players enable row level security;
revoke all on table public.players from anon, authenticated;
grant select on table public.players to authenticated;
drop policy if exists players_own_select on public.players;
create policy players_own_select on public.players for select to authenticated using (account = (select auth.uid()));

-- sync_players: push the device's changed players and get all of the account's back, in one call. Per player the
-- latest `updated` wins; an id that belongs to another account is skipped; deleted players come back as tombstones.
create or replace function public.sync_players(p_rows jsonb)
returns setof public.players
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); r jsonb; pid uuid;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if p_rows is not null and jsonb_typeof(p_rows) = 'array' and jsonb_array_length(p_rows) <= 50 then
    for r in select value from jsonb_array_elements(p_rows) loop
      begin pid := (r->>'id')::uuid; exception when others then continue; end;
      continue when exists (select 1 from public.players where id = pid and account <> me);
      insert into public.players as p (id, account, name, level, lefty, pics_detail, tees, bag, share, created, updated, deleted)
      values (pid, me, left(coalesce(nullif(btrim(r->>'name'), ''), 'Player'), 14),
        case when r->>'level' in ('junior', 'short', 'average', 'long', 'tour') then r->>'level' else 'average' end,
        coalesce((r->>'lefty')::boolean, false), coalesce((r->>'pics_detail')::boolean, false),
        case when coalesce(r->>'tees', '') ~ '^(suggested|[0-5])$' then r->>'tees' else 'suggested' end,
        case when jsonb_typeof(r->'bag') = 'array' and jsonb_array_length(r->'bag') <= 14 then r->'bag' else '[]'::jsonb end,
        coalesce((r->>'share')::boolean, true),
        coalesce(to_timestamp((r->>'created')::bigint / 1000.0), now()),
        coalesce(to_timestamp((r->>'updated')::bigint / 1000.0), now()),
        coalesce((r->>'deleted')::boolean, false))
      on conflict (id) do update set
        name = excluded.name, level = excluded.level, lefty = excluded.lefty, pics_detail = excluded.pics_detail,
        tees = excluded.tees, bag = excluded.bag, share = excluded.share, updated = excluded.updated,
        deleted = p.deleted or excluded.deleted
      where p.account = me and p.updated < excluded.updated;
    end loop;
  end if;
  return query select * from public.players where account = me;
end;
$$;
revoke all on function public.sync_players(jsonb) from public, anon;
grant execute on function public.sync_players(jsonb) to authenticated;

-- a player who moved out of an account: the name its scorecards still show
create table if not exists public.former_players (
  account uuid        not null references auth.users (id) on delete cascade,
  id      uuid        not null,
  name    text        not null,
  left_at timestamptz not null default now(),
  primary key (account, id)
);
alter table public.former_players enable row level security;
revoke all on table public.former_players from anon, authenticated;
grant select on table public.former_players to authenticated;
drop policy if exists former_own on public.former_players;
create policy former_own on public.former_players for select to authenticated using (account = (select auth.uid()));

-- owners (play-data reviews) ------------------------------------------------------------------------------------
create table if not exists public.owners (account uuid primary key references auth.users (id) on delete cascade);
alter table public.owners enable row level security;
revoke all on table public.owners from anon, authenticated;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.owners o where o.account = auth.uid()) $$;
revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

-- play_records: who owns a row --------------------------------------------------------------------------------
alter table public.play_records add column if not exists account uuid references auth.users (id) on delete cascade;
alter table public.play_records add column if not exists share boolean not null default true;
create index if not exists play_records_account_player_t on public.play_records (account, player, t desc);
grant select on table public.play_records to authenticated;
drop policy if exists records_own_or_owner on public.play_records;
create policy records_own_or_owner on public.play_records for select to authenticated
  using (account = (select auth.uid()) or (share and (select public.is_owner())));

-- a player's Share play data follows to their records
create or replace function public.players_share_follow() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.share is distinct from old.share then
    update public.play_records set share = new.share where account = new.account and player = new.id::text;
  end if;
  return new;
end;
$$;
revoke all on function public.players_share_follow() from public;
drop trigger if exists players_share_follow on public.players;
create trigger players_share_follow after update of share on public.players for each row execute function public.players_share_follow();

-- add_play_records: signed in, the account's players or guests -------------------------------------------------
create or replace function public.add_play_records(device text, records jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  r jsonb;
  pl text;
  is_guest boolean;
  sh boolean;
  n integer := 0;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if add_play_records.device is null or add_play_records.device !~ '^d-[a-z0-9]{6,16}$' then raise exception 'bad device id'; end if;
  if records is null or jsonb_typeof(records) <> 'array' or jsonb_array_length(records) > 200 then raise exception 'bad batch'; end if;
  for r in select value from jsonb_array_elements(records) loop
    continue when jsonb_typeof(r) <> 'object'
      or coalesce(r->>'id', '') = '' or length(r->>'id') > 80
      or coalesce(r->>'live', 'true') = 'false'
      or pg_column_size(r) > 32768;
    pl := left(r->>'player', 40);
    is_guest := coalesce(r->>'guest', 'false') = 'true';
    if is_guest then
      sh := coalesce(r->>'share', 'true') <> 'false';
    else
      select p.share into sh from public.players p where p.account = me and p.id::text = pl and not p.deleted;
      continue when not found;                      -- not this account's player: skipped
    end if;
    insert into public.play_records as p (device, id, account, share, player, guest, kind, mode, game, course, build, tune, t, record)
    values (
      add_play_records.device, r->>'id', me, sh, pl, is_guest,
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
      account = excluded.account, share = excluded.share,
      record = excluded.record, player = excluded.player, guest = excluded.guest, kind = excluded.kind, mode = excluded.mode,
      game = excluded.game, course = excluded.course, build = excluded.build, tune = excluded.tune, t = excluded.t, updated_at = now()
    where p.account is null or p.account = excluded.account;   -- never another account's row
    if found then n := n + 1; end if;
  end loop;
  return n;
end;
$$;
revoke all on function public.add_play_records(text, jsonb) from public, anon;
grant execute on function public.add_play_records(text, jsonb) to authenticated;

-- claim a device's rows sent before accounts ------------------------------------------------------------------
create or replace function public.claim_device(device text)
returns integer
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); n integer;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if claim_device.device is null or claim_device.device !~ '^d-[a-z0-9]{6,16}$' then raise exception 'bad device id'; end if;
  update public.play_records p set account = me where p.device = claim_device.device and p.account is null;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.claim_device(text) from public, anon;
grant execute on function public.claim_device(text) to authenticated;

-- merge one player into another (both the caller's) -----------------------------------------------------------
create or replace function public.merge_players(p_from uuid, p_into uuid)
returns integer
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); n integer;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if p_from = p_into then raise exception 'same player'; end if;
  if not exists (select 1 from public.players where id = p_from and account = me and not deleted)
     or not exists (select 1 from public.players where id = p_into and account = me and not deleted) then
    raise exception 'not your players';
  end if;
  update public.play_records
     set player = p_into::text, record = jsonb_set(record, '{player}', to_jsonb(p_into::text)), updated_at = now()
   where account = me and player = p_from::text;
  get diagnostics n = row_count;
  update public.players set deleted = true, updated = now() where id = p_from;
  return n;
end;
$$;
revoke all on function public.merge_players(uuid, uuid) from public, anon;
grant execute on function public.merge_players(uuid, uuid) to authenticated;

-- moving a player out: the offer and its acceptance --------------------------------------------------------------
create table if not exists public.player_offers (
  hash     text        primary key,
  player   uuid        not null references public.players (id) on delete cascade,
  account  uuid        not null references auth.users (id) on delete cascade,
  expires  timestamptz not null,
  used_at  timestamptz
);
alter table public.player_offers enable row level security;
revoke all on table public.player_offers from anon, authenticated;

create or replace function public.offer_player(p_player uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); secret text;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if not exists (select 1 from public.players where id = p_player and account = me and not deleted) then raise exception 'not your player'; end if;
  secret := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  delete from public.player_offers where player = p_player or expires < now() - interval '1 day';
  insert into public.player_offers (hash, player, account, expires)
    values (encode(sha256(convert_to(secret, 'utf8')), 'hex'), p_player, me, now() + interval '15 minutes');
  return secret;
end;
$$;
revoke all on function public.offer_player(uuid) from public, anon;
grant execute on function public.offer_player(uuid) to authenticated;

create or replace function public.accept_player(p_secret text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); o public.player_offers; pl public.players;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select * into o from public.player_offers
   where hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'utf8')), 'hex') for update;
  if not found or o.used_at is not null or o.expires < now() then raise exception 'offer not valid'; end if;
  if o.account = me then raise exception 'already yours'; end if;
  select * into pl from public.players where id = o.player and account = o.account and not deleted for update;
  if not found then raise exception 'player not available'; end if;
  update public.player_offers set used_at = now() where hash = o.hash;
  insert into public.former_players (account, id, name) values (o.account, pl.id, pl.name)
    on conflict (account, id) do update set name = excluded.name, left_at = now();
  update public.players set account = me, updated = now() where id = pl.id;
  -- the player's hole and round records: a copy for the new account, the originals stay on the giving one
  insert into public.play_records (device, id, account, share, player, guest, kind, mode, game, course, build, tune, t, record)
    select device, id || '.m', me, share, player, guest, kind, mode, game, course, build, tune, t,
           jsonb_set(record, '{id}', to_jsonb(id || '.m'))
      from public.play_records
     where account = o.account and player = pl.id::text and kind in ('round', 'hole')
    on conflict (device, id) do nothing;
  -- everything else of theirs moves
  update public.play_records set account = me, updated_at = now()
   where account = o.account and player = pl.id::text and kind not in ('round', 'hole');
  select * into pl from public.players where id = pl.id;
  return to_jsonb(pl);
end;
$$;
revoke all on function public.accept_player(text) from public, anon;
grant execute on function public.accept_player(text) to authenticated;

-- delete my data -------------------------------------------------------------------------------------------------
create or replace function public.delete_my_data()
returns void
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  delete from public.play_records where account = me;
  delete from public.player_offers where account = me;
  delete from public.players where account = me;
  delete from public.former_players where account = me;
  delete from public.owners where account = me;
  delete from auth.users where id = me;
end;
$$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;

-- keep-alive ----------------------------------------------------------------------------------------------------
create or replace function public.ping() returns text language sql stable set search_path = public as $$ select 'ok'::text $$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

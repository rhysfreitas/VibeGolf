-- Friends, leaderboards, activity and problem capture: stage 3 part A (the project's claude/brief-profiles-stage3.md;
-- Rhys's picks of 11 December 2026).
--
--   friend_codes     a short code per account (6 characters from 23456789ABCDEFGHJKMNPQRSTUVWXYZ: nothing that can
--                    be mixed up), made the first time the account asks for it.
--   friend_links     one row per request, from → to: pending, accepted, declined, or blocked (from blocks to). Two
--                    accounts are friends when a row between them, either way, is accepted.
--   players.holder   the account holder: the one player of an account friends ever see. Exactly one (a partial
--                    unique index); with none flagged, the oldest player is the holder (holder_of()).
--   What a friend can read is only what these functions return: the holder's name, and for finished rounds of real
--   swings with no simulated one, the course or game, the difficulty or tee set, the score and the date. Nothing
--   opens play_records or players to another account; shots, bags and the other players stay unreadable.
--   Scores come from the player's own device and aren't verified: acceptable among friends.
--   Rounds that count: kind 'round', finished, live, not sim; a course round of 9 holes or more played by the holder
--   (its record is stamped with the player it is for); a mini game where the holder sat in a seat (seats[].player),
--   or a game played alone by the holder.
--   friend_feed()    the last finished rounds of me and my friends, each marked when it was a new best then.
--   Presence: each account tracks itself on the private Realtime topic p:<account>; it and its friends may listen.
--   Problems: records of kind 'problem' (uncaught errors, R10 link failures, page load times; no personal content)
--   come through add_play_records like any other, at most 60 a device an hour.
--   Owner functions (plays by day, active accounts and devices, abandoned rounds, feel ratings, problems) for the
--   dashboard a later chat builds; an owner account (owners) or a direct database connection only.

-- friend codes ------------------------------------------------------------------------------------------------------
create table if not exists public.friend_codes (
  account uuid primary key references auth.users (id) on delete cascade,
  code    text not null unique check (code ~ '^[2-9A-HJKMNP-Z]{6}$'),
  created timestamptz not null default now()
);
alter table public.friend_codes enable row level security;
revoke all on table public.friend_codes from anon, authenticated;

create table if not exists public.friend_links (
  from_acct uuid not null references auth.users (id) on delete cascade,
  to_acct   uuid not null references auth.users (id) on delete cascade,
  status    text not null check (status in ('pending', 'accepted', 'declined', 'blocked')),
  created   timestamptz not null default now(),
  updated   timestamptz not null default now(),
  primary key (from_acct, to_acct),
  check (from_acct <> to_acct)
);
create index if not exists friend_links_to on public.friend_links (to_acct);
alter table public.friend_links enable row level security;
revoke all on table public.friend_links from anon, authenticated;

-- the holder ------------------------------------------------------------------------------------------------------
alter table public.players add column if not exists holder boolean not null default false;
create unique index if not exists players_one_holder on public.players (account) where holder and not deleted;

create or replace function public.holder_of(p_account uuid) returns uuid
language sql stable security definer set search_path = public
as $$
  select id from public.players where account = p_account and not deleted
   order by holder desc, created asc, id asc limit 1
$$;
revoke all on function public.holder_of(uuid) from public, anon, authenticated;

create or replace function public.set_holder(p_player uuid) returns boolean
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if not exists (select 1 from public.players where id = p_player and account = me and not deleted) then raise exception 'not your player'; end if;
  update public.players set holder = false where account = me and holder and id <> p_player;
  update public.players set holder = true where id = p_player;
  return true;
end;
$$;
revoke all on function public.set_holder(uuid) from public, anon;
grant execute on function public.set_holder(uuid) to authenticated;

-- friendship helpers ------------------------------------------------------------------------------------------------
create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public
as $$
  select a is not null and b is not null and exists (select 1 from public.friend_links
    where status = 'accepted' and ((from_acct = a and to_acct = b) or (from_acct = b and to_acct = a)))
$$;
revoke all on function public.are_friends(uuid, uuid) from public, anon, authenticated;

-- me and my accepted friends
create or replace function public.friend_circle() returns setof uuid
language sql stable security definer set search_path = public
as $$
  select auth.uid() where auth.uid() is not null
  union
  select case when from_acct = auth.uid() then to_acct else from_acct end
    from public.friend_links where status = 'accepted' and auth.uid() in (from_acct, to_acct)
$$;
revoke all on function public.friend_circle() from public, anon, authenticated;

create or replace function public.holder_name(p_account uuid) returns text
language sql stable security definer set search_path = public
as $$ select name from public.players where id = public.holder_of(p_account) $$;
revoke all on function public.holder_name(uuid) from public, anon, authenticated;

-- the code ---------------------------------------------------------------------------------------------------------
create or replace function public.my_friend_code() returns text
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); c text; a text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; i int; tries int := 0;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select code into c from public.friend_codes where account = me;
  if found then return c; end if;
  loop
    c := '';
    for i in 1..6 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    begin
      insert into public.friend_codes (account, code) values (me, c);
      return c;
    exception when unique_violation then
      tries := tries + 1; if tries > 20 then raise; end if;
      select code into c from public.friend_codes where account = me; if found then return c; end if;
    end;
  end loop;
end;
$$;
revoke all on function public.my_friend_code() from public, anon;
grant execute on function public.my_friend_code() to authenticated;

-- a code → the holder's name, to confirm before sending (nothing else about the account)
create or replace function public.find_friend_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); acct uuid; c text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select account into acct from public.friend_codes where code = c;
  if not found then return jsonb_build_object('status', 'none'); end if;
  if acct = me then return jsonb_build_object('status', 'self'); end if;
  if exists (select 1 from public.friend_links where from_acct = acct and to_acct = me and status = 'blocked') then return jsonb_build_object('status', 'none'); end if;
  return jsonb_build_object('status', case when public.are_friends(me, acct) then 'friends' else 'ok' end, 'name', coalesce(public.holder_name(acct), 'A golfer'), 'code', c);
end;
$$;
revoke all on function public.find_friend_code(text) from public, anon;
grant execute on function public.find_friend_code(text) to authenticated;

-- send a request by code: 'sent' | 'accepted' (they had asked me) | 'friends' | 'waiting' | 'self' | 'none' | 'limit'
create or replace function public.request_friend(p_code text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); acct uuid; c text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g')); l public.friend_links;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select account into acct from public.friend_codes where code = c;
  if not found then return jsonb_build_object('status', 'none'); end if;
  if acct = me then return jsonb_build_object('status', 'self'); end if;
  if exists (select 1 from public.friend_links where from_acct = acct and to_acct = me and status = 'blocked') then return jsonb_build_object('status', 'none'); end if;
  if public.are_friends(me, acct) then return jsonb_build_object('status', 'friends'); end if;
  -- they asked me already: that's a yes both ways
  select * into l from public.friend_links where from_acct = acct and to_acct = me;
  if found and l.status = 'pending' then
    update public.friend_links set status = 'accepted', updated = now() where from_acct = acct and to_acct = me;
    return jsonb_build_object('status', 'accepted', 'name', public.holder_name(acct));
  end if;
  if (select count(*) from public.friend_links where from_acct = me and status = 'pending') >= 30 then return jsonb_build_object('status', 'limit'); end if;
  select * into l from public.friend_links where from_acct = me and to_acct = acct;
  if found and l.status = 'pending' then return jsonb_build_object('status', 'waiting', 'name', public.holder_name(acct)); end if;
  insert into public.friend_links (from_acct, to_acct, status) values (me, acct, 'pending')
    on conflict (from_acct, to_acct) do update set status = 'pending', updated = now();
  return jsonb_build_object('status', 'sent', 'name', public.holder_name(acct));
end;
$$;
revoke all on function public.request_friend(text) from public, anon;
grant execute on function public.request_friend(text) to authenticated;

-- answer a request sent to me
create or replace function public.answer_friend(p_from uuid, p_accept boolean) returns boolean
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  update public.friend_links set status = case when p_accept then 'accepted' else 'declined' end, updated = now()
   where from_acct = p_from and to_acct = me and status = 'pending';
  return found;
end;
$$;
revoke all on function public.answer_friend(uuid, boolean) from public, anon;
grant execute on function public.answer_friend(uuid, boolean) to authenticated;

-- remove a friend (or cancel my request); with p_block they can't find me or ask again
create or replace function public.remove_friend(p_other uuid, p_block boolean default false) returns boolean
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  delete from public.friend_links where (from_acct = me and to_acct = p_other) or (from_acct = p_other and to_acct = me);
  if p_block then insert into public.friend_links (from_acct, to_acct, status) values (me, p_other, 'blocked'); end if;
  return true;
end;
$$;
revoke all on function public.remove_friend(uuid, boolean) from public, anon;
grant execute on function public.remove_friend(uuid, boolean) to authenticated;

-- my friends and requests: the other account, its holder's name, and where it stands
create or replace function public.my_friends()
returns table (account uuid, name text, state text, since timestamptz)
language sql stable security definer set search_path = public
as $$
  select case when l.from_acct = auth.uid() then l.to_acct else l.from_acct end,
         coalesce(public.holder_name(case when l.from_acct = auth.uid() then l.to_acct else l.from_acct end), 'A golfer'),
         case when l.status = 'accepted' then 'friend' when l.from_acct = auth.uid() then 'outgoing' else 'incoming' end,
         l.updated
    from public.friend_links l
   where auth.uid() in (l.from_acct, l.to_acct) and l.status = 'pending' or (auth.uid() in (l.from_acct, l.to_acct) and l.status = 'accepted')
   order by 3, 2
$$;
revoke all on function public.my_friends() from public, anon;
grant execute on function public.my_friends() to authenticated;

-- the rounds that count, for me and my friends (internal) ------------------------------------------------------------
create or replace function public.circle_rounds()
returns table (account uuid, name text, me boolean, mode text, course text, game text, difficulty text,
               score numeric, total int, to_par int, holes int, par int, tee text, tee_name text, tee_color text, course_name text, t timestamptz)
language sql stable security definer set search_path = public
as $$
  with circle as (select c as account, public.holder_of(c) as holder from public.friend_circle() c)
  select c.account, p.name, c.account = auth.uid(), r.mode, r.course, r.game,
         coalesce(s.seat->>'difficulty', r.record->>'difficulty'),
         case when coalesce(s.seat->>'score', r.record->>'score') ~ '^-?[0-9]+(\.[0-9]+)?$' then coalesce(s.seat->>'score', r.record->>'score')::numeric end,
         case when (r.record->>'total') ~ '^-?[0-9]+$' then (r.record->>'total')::int end,
         case when (r.record->>'toPar') ~ '^-?[0-9]+$' then (r.record->>'toPar')::int end,
         case when (r.record->>'holes') ~ '^[0-9]+$' then (r.record->>'holes')::int end,
         case when (r.record->>'par') ~ '^[0-9]+$' then (r.record->>'par')::int end,
         left(r.record->>'tee', 24), left(r.record->>'teeName', 24), left(r.record->>'teeColor', 16), left(r.record->>'courseName', 40),
         coalesce(r.t, r.received_at)
    from circle c
    join public.players p on p.id = c.holder
    join public.play_records r on r.account = c.account and r.kind = 'round'
    left join lateral (
      select x as seat from jsonb_array_elements(case when jsonb_typeof(r.record->'seats') = 'array' then r.record->'seats' else '[]'::jsonb end) x
       where x->>'player' = c.holder::text limit 1) s on true
   where r.record->>'finished' = 'true' and r.record->>'live' = 'true' and coalesce(r.record->>'sim', 'false') <> 'true'
     and ((r.mode = 'course' and r.player = c.holder::text and coalesce((r.record->>'holes') ~ '^[0-9]+$' and (r.record->>'holes')::int >= 9, false))
       or (r.mode = 'game' and (s.seat is not null or (r.player = c.holder::text and coalesce(r.record->>'players', '1') = '1'))))
$$;
revoke all on function public.circle_rounds() from public, anon, authenticated;

-- best 9-hole round on a course, me and my friends
create or replace function public.friend_board_course(p_course text)
returns table (account uuid, name text, me boolean, total int, to_par int, tee text, tee_name text, tee_color text, t timestamptz)
language sql stable security definer set search_path = public
as $$
  select account, name, me, total, to_par, tee, tee_name, tee_color, t from (
    select distinct on (account) account, name, me, total, to_par, tee, tee_name, tee_color, t
      from public.circle_rounds() where mode = 'course' and course = p_course and total is not null
     order by account, total asc, t asc) b
   order by total asc, t asc
$$;
revoke all on function public.friend_board_course(text) from public, anon;
grant execute on function public.friend_board_course(text) to authenticated;

-- best score in a mini game at a difficulty, me and my friends
create or replace function public.friend_board_game(p_game text, p_difficulty text)
returns table (account uuid, name text, me boolean, score numeric, t timestamptz)
language sql stable security definer set search_path = public
as $$
  select account, name, me, score, t from (
    select distinct on (account) account, name, me, score, t
      from public.circle_rounds() where mode = 'game' and game = p_game and difficulty = p_difficulty and score is not null
     order by account, score desc, t asc) b
   order by score desc, t asc
$$;
revoke all on function public.friend_board_game(text, text) from public, anon;
grant execute on function public.friend_board_game(text, text) to authenticated;

-- what me and my friends played lately, each marked when it was a new best then
create or replace function public.friend_feed(p_limit int default 30)
returns table (account uuid, name text, me boolean, mode text, course text, course_name text, game text, difficulty text,
               score numeric, total int, to_par int, tee_name text, tee_color text, best boolean, t timestamptz)
language sql stable security definer set search_path = public
as $$
  select account, name, me, mode, course, course_name, game, difficulty, score, total, to_par, tee_name, tee_color,
         case when mode = 'course' then total < coalesce(prev_low, 1e9) else score > coalesce(prev_high, -1e9) end and (prev_low is not null or prev_high is not null),
         t
    from (select r.*,
            min(total) over (partition by account, mode, course order by t rows between unbounded preceding and 1 preceding) as prev_low,
            max(score) over (partition by account, mode, game, difficulty order by t rows between unbounded preceding and 1 preceding) as prev_high
            from public.circle_rounds() r) x
   order by t desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100)
$$;
revoke all on function public.friend_feed(int) from public, anon;
grant execute on function public.friend_feed(int) to authenticated;

-- presence: p:<account> is tracked by its account and heard by it and its friends ----------------------------------
create or replace function public.presence_topic_ok(p_topic text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare me uuid := auth.uid(); who uuid;
begin
  if me is null or p_topic is null or p_topic !~ '^p:[0-9a-f-]{36}$' then return false; end if;
  who := substr(p_topic, 3)::uuid;
  if who = me then return true; end if;
  return not p_write and public.are_friends(me, who);
end;
$$;
revoke all on function public.presence_topic_ok(text, boolean) from public, anon;
grant execute on function public.presence_topic_ok(text, boolean) to authenticated;

drop policy if exists vibegolf_presence_listen on realtime.messages;
create policy vibegolf_presence_listen on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('presence', 'broadcast') and public.presence_topic_ok((select realtime.topic()), false));
drop policy if exists vibegolf_presence_track on realtime.messages;
create policy vibegolf_presence_track on realtime.messages for insert to authenticated
  with check (realtime.messages.extension = 'presence' and public.presence_topic_ok((select realtime.topic()), true));

-- add_play_records: problems carry no player; at most 60 a device an hour ------------------------------------------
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
  is_problem boolean;
  sh boolean;
  probs integer;
  n integer := 0;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if add_play_records.device is null or add_play_records.device !~ '^d-[a-z0-9]{6,16}$' then raise exception 'bad device id'; end if;
  if records is null or jsonb_typeof(records) <> 'array' or jsonb_array_length(records) > 200 then raise exception 'bad batch'; end if;
  select count(*) into probs from public.play_records p
   where p.device = add_play_records.device and p.kind = 'problem' and p.received_at > now() - interval '1 hour';
  for r in select value from jsonb_array_elements(records) loop
    continue when jsonb_typeof(r) <> 'object'
      or coalesce(r->>'id', '') = '' or length(r->>'id') > 80
      or coalesce(r->>'live', 'true') = 'false'
      or pg_column_size(r) > 32768;
    pl := left(r->>'player', 40);
    is_guest := coalesce(r->>'guest', 'false') = 'true';
    is_problem := coalesce(r->>'kind', '') = 'problem';
    if is_problem then
      continue when probs >= 60;
      probs := probs + 1; sh := coalesce(r->>'share', 'true') <> 'false'; pl := null;
    elsif is_guest then
      sh := coalesce(r->>'share', 'true') <> 'false';
    else
      select p.share into sh from public.players p where p.account = me and p.id::text = pl and not p.deleted;
      continue when not found;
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
    where p.account is null or p.account = excluded.account;
    if found then n := n + 1; end if;
  end loop;
  return n;
end;
$$;
revoke all on function public.add_play_records(text, jsonb) from public, anon;
grant execute on function public.add_play_records(text, jsonb) to authenticated;

-- owner functions (for the dashboard a later chat builds) ------------------------------------------------------------
-- an owner account, or a direct database connection (the connector, the SQL editor): never another API caller
create or replace function public.owner_ok() returns boolean
language sql stable security definer set search_path = public
as $$ select public.is_owner() or session_user not in ('authenticator', 'anon', 'authenticated') $$;
revoke all on function public.owner_ok() from public, anon, authenticated;

create or replace function public.owner_plays_by_day(p_days int default 30)
returns table (day date, mode text, what text, rounds bigint, shots bigint, accounts bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.owner_ok() then raise exception 'owners only' using errcode = '42501'; end if;
  return query
    select (coalesce(t, received_at))::date, r.mode, coalesce(r.course, r.game, r.mode),
           count(*) filter (where kind = 'round'), count(*) filter (where kind in ('shot', 'putt')), count(distinct account)
      from public.play_records r where coalesce(t, received_at) > now() - make_interval(days => p_days) and kind in ('round', 'shot', 'putt')
     group by 1, 2, 3 order by 1 desc, 5 desc;
end;
$$;

create or replace function public.owner_active(p_days int default 30)
returns table (day date, accounts bigint, devices bigint, players bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.owner_ok() then raise exception 'owners only' using errcode = '42501'; end if;
  return query
    select (coalesce(t, received_at))::date, count(distinct account), count(distinct device), count(distinct player)
      from public.play_records where coalesce(t, received_at) > now() - make_interval(days => p_days)
     group by 1 order by 1 desc;
end;
$$;

create or replace function public.owner_abandoned(p_days int default 60)
returns table (mode text, what text, rounds bigint, finished bigint, left_at jsonb)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.owner_ok() then raise exception 'owners only' using errcode = '42501'; end if;
  return query
    select r.mode, coalesce(r.course, r.game), count(*), count(*) filter (where record->>'finished' = 'true'),
           jsonb_agg(coalesce(record->'at', record->'quit')) filter (where record->>'finished' <> 'true')
      from public.play_records r where kind = 'round' and coalesce(t, received_at) > now() - make_interval(days => p_days)
     group by 1, 2 order by 3 desc;
end;
$$;

create or replace function public.owner_feel(p_days int default 60)
returns table (game text, difficulty text, tune int, too_easy bigint, about_right bigint, too_hard bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.owner_ok() then raise exception 'owners only' using errcode = '42501'; end if;
  return query
    select r.game, record->>'difficulty', r.tune,
           count(*) filter (where record->>'feel' = 'easy'), count(*) filter (where record->>'feel' = 'right'), count(*) filter (where record->>'feel' = 'hard')
      from public.play_records r where kind = 'round' and mode = 'game' and record ? 'feel' and record->>'feel' is not null
       and coalesce(t, received_at) > now() - make_interval(days => p_days)
     group by 1, 2, 3 order by 1, 2, 3;
end;
$$;

create or replace function public.owner_problems(p_days int default 14)
returns table (what text, message text, page text, build text, device_kind text, browser text, shell text, n bigint, devices bigint, last timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.owner_ok() then raise exception 'owners only' using errcode = '42501'; end if;
  return query
    select record->>'what', left(record->>'message', 200), record->>'page', r.build,
           record#>>'{device,kind}', record#>>'{device,browser}', record#>>'{device,shell}',
           count(*), count(distinct device), max(coalesce(t, received_at))
      from public.play_records r where kind = 'problem' and coalesce(t, received_at) > now() - make_interval(days => p_days)
     group by 1, 2, 3, 4, 5, 6, 7 order by 8 desc;
end;
$$;
revoke all on function public.owner_plays_by_day(int) from public, anon;
revoke all on function public.owner_active(int) from public, anon;
revoke all on function public.owner_abandoned(int) from public, anon;
revoke all on function public.owner_feel(int) from public, anon;
revoke all on function public.owner_problems(int) from public, anon;
grant execute on function public.owner_plays_by_day(int), public.owner_active(int), public.owner_abandoned(int), public.owner_feel(int), public.owner_problems(int) to authenticated;

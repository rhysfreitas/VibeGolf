-- Rooms: playing together online (claude/brief-profiles-stage3.md, part B; Rhys's picks 12 December 2026).
--
-- A room holds up to four accounts, each played by its holder. The database keeps the authoritative state: the room,
-- its players and an ordered log of events (who joined, the start with its settings, each shot, each lie, each hole
-- out, reactions, skips and drops). Clients rebuild the round from the log (src/online/room.js), so a reload or a
-- dropped connection picks up where it was. Every change is announced once on Realtime (private topic room:<id>,
-- event 'ev', the event itself); invites go to the invitee's own topic u:<account>.
--
-- Nothing here is readable directly: RLS on, no policies, no privileges; every read and write is a security-definer
-- function that checks the caller is in the room (or the host, for host-only steps).

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'course' check (mode in ('course', 'horse', 'bowling')),
  target text,                                   -- the course id, or the game's difficulty for a mini game
  play text not null default 'turns' check (play in ('turns', 'together')),
  settings jsonb not null default '{}'::jsonb,   -- set at the start: the seed (conditions, wind, pins and rolls come from it)
  state text not null default 'open' check (state in ('open', 'playing', 'done', 'closed')),
  seq bigint not null default 0,                 -- the last event's number
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;

create table if not exists public.room_players (
  room uuid not null references public.rooms(id) on delete cascade,
  account uuid not null references auth.users(id) on delete cascade,
  player uuid,                                   -- the account holder's player id when they joined
  name text,
  seat int,                                      -- 1..4 in the order they joined; their colour follows it
  tee text,
  status text not null default 'invited' check (status in ('invited', 'joined', 'declined', 'left', 'dropped')),
  invited_by uuid,
  at timestamptz not null default now(),
  primary key (room, account)
);
alter table public.room_players enable row level security;
revoke all on public.room_players from anon, authenticated;
create index if not exists room_players_account on public.room_players (account, status);

create table if not exists public.room_events (
  room uuid not null references public.rooms(id) on delete cascade,
  seq bigint not null,
  account uuid,
  kind text not null,
  data jsonb not null default '{}'::jsonb,
  at timestamptz not null default now(),
  primary key (room, seq)
);
alter table public.room_events enable row level security;
revoke all on public.room_events from anon, authenticated;
create index if not exists room_events_by on public.room_events (account, at);

-- internal: append an event and announce it -------------------------------------------------------------------------
create or replace function public.room_append(p_room uuid, p_account uuid, p_kind text, p_data jsonb) returns bigint
language plpgsql security definer set search_path = public
as $$
declare n bigint; ev jsonb;
begin
  update public.rooms set seq = seq + 1, updated = now() where id = p_room returning seq into n;
  if n is null then return null; end if;
  insert into public.room_events (room, seq, account, kind, data) values (p_room, n, p_account, p_kind, coalesce(p_data, '{}'::jsonb));
  ev := jsonb_build_object('seq', n, 'account', p_account, 'kind', p_kind, 'data', coalesce(p_data, '{}'::jsonb), 'at', (extract(epoch from now()) * 1000)::bigint);
  perform realtime.send(ev, 'ev', 'room:' || p_room::text, true);
  return n;
end;
$$;
revoke all on function public.room_append(uuid, uuid, text, jsonb) from public, anon, authenticated;

-- internal: is the caller in the room (any status but declined), joined, the host
create or replace function public.room_member(p_room uuid, p_joined boolean default true) returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.room_players rp where rp.room = p_room and rp.account = auth.uid()
    and (case when p_joined then rp.status = 'joined' else rp.status <> 'declined' end));
$$;
revoke all on function public.room_member(uuid, boolean) from public, anon, authenticated;

-- internal: the room as a client sees it: the room, its players and the events after p_after
create or replace function public.room_view(p_room uuid, p_after bigint) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'room', (select jsonb_build_object('id', r.id, 'host', r.host, 'mode', r.mode, 'target', r.target, 'play', r.play,
              'settings', r.settings, 'state', r.state, 'seq', r.seq, 'created', r.created, 'updated', r.updated)
             from public.rooms r where r.id = p_room),
    'players', coalesce((select jsonb_agg(jsonb_build_object('account', rp.account, 'player', rp.player, 'name', rp.name,
              'seat', rp.seat, 'tee', rp.tee, 'status', rp.status, 'me', rp.account = auth.uid()) order by rp.seat nulls last, rp.at)
             from public.room_players rp where rp.room = p_room and rp.status <> 'declined'), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('seq', e.seq, 'account', e.account, 'kind', e.kind, 'data', e.data,
              'at', (extract(epoch from e.at) * 1000)::bigint) order by e.seq)
             from public.room_events e where e.room = p_room and e.seq > coalesce(p_after, 0)), '[]'::jsonb));
$$;
revoke all on function public.room_view(uuid, bigint) from public, anon, authenticated;

-- internal: leave every other room the caller is in (one room at a time)
create or replace function public.room_leave_others(p_keep uuid) returns void
language plpgsql security definer set search_path = public
as $$
declare r record;
begin
  for r in select rp.room from public.room_players rp join public.rooms x on x.id = rp.room
           where rp.account = auth.uid() and rp.status = 'joined' and rp.room <> coalesce(p_keep, '00000000-0000-0000-0000-000000000000'::uuid)
             and x.state in ('open', 'playing') loop
    perform public.room_leave(r.room);
  end loop;
end;
$$;
revoke all on function public.room_leave_others(uuid) from public, anon, authenticated;

-- open a room: the caller hosts it and sits in seat 1 -----------------------------------------------------------------
create or replace function public.room_open(p_mode text, p_target text, p_play text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); rid uuid; hp uuid;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if p_mode not in ('course', 'horse', 'bowling') or p_play not in ('turns', 'together') or length(coalesce(p_target, '')) > 40 then raise exception 'bad room'; end if;
  if (select count(*) from public.rooms where host = me and created > now() - interval '1 hour') >= 20 then raise exception 'too many rooms'; end if;
  perform public.room_leave_others(null);
  hp := public.holder_of(me);
  insert into public.rooms (host, mode, target, play) values (me, p_mode, p_target, p_play) returning id into rid;
  insert into public.room_players (room, account, player, name, seat, status) values (rid, me, hp, public.holder_name(me), 1, 'joined');
  perform public.room_append(rid, me, 'open', jsonb_build_object('mode', p_mode, 'target', p_target, 'play', p_play));
  return public.room_view(rid, 0);
end;
$$;

-- the host changes the mode, course or way of playing while the room is open
create or replace function public.room_set(p_room uuid, p_mode text, p_target text, p_play text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.rooms where id = p_room and host = me and state = 'open') then raise exception 'not your open room'; end if;
  if p_mode not in ('course', 'horse', 'bowling') or p_play not in ('turns', 'together') or length(coalesce(p_target, '')) > 40 then raise exception 'bad room'; end if;
  update public.rooms set mode = p_mode, target = p_target, play = p_play where id = p_room;
  perform public.room_append(p_room, me, 'set', jsonb_build_object('mode', p_mode, 'target', p_target, 'play', p_play));
  return public.room_view(p_room, 0);
end;
$$;

-- the host invites a friend (up to four in a room); the friend hears it on u:<account>
create or replace function public.room_invite(p_room uuid, p_friend uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); taken int;
begin
  if not exists (select 1 from public.rooms where id = p_room and host = me and state = 'open') then raise exception 'not your open room'; end if;
  if p_friend = me or not public.are_friends(me, p_friend) then raise exception 'not a friend'; end if;
  select count(*) into taken from public.room_players where room = p_room and status in ('joined', 'invited') and account <> p_friend;
  if taken >= 4 then return jsonb_build_object('status', 'full'); end if;
  insert into public.room_players (room, account, name, status, invited_by) values (p_room, p_friend, public.holder_name(p_friend), 'invited', me)
  on conflict (room, account) do update set status = 'invited', at = now(), invited_by = me where room_players.status <> 'joined';
  perform public.room_append(p_room, me, 'invite', jsonb_build_object('account', p_friend));
  perform realtime.send(jsonb_build_object('room', p_room, 'from', public.holder_name(me), 'account', me), 'invite', 'u:' || p_friend::text, true);
  return jsonb_build_object('status', 'sent');
end;
$$;

-- an invitee joins or declines; a player who left or was dropped can come back while the round is on
create or replace function public.room_answer(p_room uuid, p_join boolean) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); rp public.room_players; rs text; nseat int;
begin
  select * into rp from public.room_players where room = p_room and account = me;
  select state into rs from public.rooms where id = p_room;
  if rp.account is null or rs is null then raise exception 'no such invite'; end if;
  if not p_join then
    if rp.status = 'invited' then
      update public.room_players set status = 'declined' where room = p_room and account = me;
      perform public.room_append(p_room, me, 'decline', '{}'::jsonb);
    end if;
    return jsonb_build_object('status', 'declined');
  end if;
  if rp.status = 'joined' then return public.room_view(p_room, 0); end if;
  if rp.status = 'invited' and rs <> 'open' then return jsonb_build_object('status', 'started'); end if;
  if rp.status in ('left', 'dropped') and rs not in ('open', 'playing') then return jsonb_build_object('status', 'over'); end if;
  if rp.status = 'declined' then return jsonb_build_object('status', 'declined'); end if;
  perform public.room_leave_others(p_room);
  nseat := coalesce(rp.seat, (select coalesce(max(seat), 0) + 1 from public.room_players where room = p_room));
  update public.room_players set status = 'joined', seat = nseat, player = coalesce(player, public.holder_of(me)),
    name = public.holder_name(me), at = now() where room = p_room and account = me;
  perform public.room_append(p_room, me, case when rp.status = 'invited' then 'join' else 'rejoin' end,
    jsonb_build_object('seat', nseat, 'name', public.holder_name(me)));
  return public.room_view(p_room, 0);
end;
$$;

-- a tee: your own, or (the host) anyone's, while the room is open
create or replace function public.room_tee(p_room uuid, p_account uuid, p_tee text) returns boolean
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); who uuid := coalesce(p_account, auth.uid());
begin
  if length(coalesce(p_tee, '')) > 24 then raise exception 'bad tee'; end if;
  if not exists (select 1 from public.rooms where id = p_room and state = 'open' and (host = me or who = me)) then return false; end if;
  update public.room_players set tee = p_tee where room = p_room and account = who and status in ('joined', 'invited');
  if not found then return false; end if;
  perform public.room_append(p_room, me, 'tee', jsonb_build_object('account', who, 'tee', p_tee));
  return true;
end;
$$;

-- the host starts the round: two or more joined; the settings (a seed) go to everyone with the start
create or replace function public.room_start(p_room uuid, p_settings jsonb) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.rooms where id = p_room and host = me and state = 'open') then raise exception 'not your open room'; end if;
  if (select count(*) from public.room_players where room = p_room and status = 'joined') < 2 then return jsonb_build_object('status', 'alone'); end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' or pg_column_size(p_settings) > 4096 then raise exception 'bad settings'; end if;
  update public.rooms set state = 'playing', settings = p_settings where id = p_room;
  update public.room_players set status = 'declined' where room = p_room and status = 'invited';
  perform public.room_append(p_room, me, 'start', jsonb_build_object('settings', p_settings));
  return public.room_view(p_room, 0);
end;
$$;

-- a shot, a lie, a hole out, a reaction, a skip or a drop (the last two the host's) while the round is on
create or replace function public.room_post(p_room uuid, p_kind text, p_data jsonb) returns bigint
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); host uuid; st text; who uuid; recent int;
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select r.host, r.state into host, st from public.rooms r where r.id = p_room;
  if st is null or st <> 'playing' or not public.room_member(p_room, true) then raise exception 'not playing in this room'; end if;
  if p_kind not in ('shot', 'lie', 'hole', 'react', 'skip', 'drop', 'done', 'back') then raise exception 'bad event'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 12288 then raise exception 'bad data'; end if;
  select count(*) into recent from public.room_events e where e.account = me and e.at > now() - interval '1 minute';
  if recent >= 40 then raise exception 'slow down' using errcode = '54000'; end if;
  if p_kind = 'react' then
    if (select count(*) from public.room_events e where e.room = p_room and e.account = me and e.kind = 'react' and e.at > now() - interval '10 seconds') >= 3 then return null; end if;
    if coalesce(p_data->>'r', '') not in ('nice', 'putt', 'unlucky', 'wow', 'ha', 'gg') then raise exception 'bad reaction'; end if;
  end if;
  if p_kind in ('skip', 'drop') then
    if me <> host then raise exception 'only the host'; end if;
    who := (p_data->>'account')::uuid;
    if who is null or who = me then raise exception 'bad player'; end if;
    if p_kind = 'drop' then update public.room_players set status = 'dropped' where room = p_room and account = who and status = 'joined'; end if;
  end if;
  if p_kind = 'done' then update public.rooms set state = 'done' where id = p_room and (me = host or not exists (
    select 1 from public.room_players where room = p_room and status = 'joined' and account <> me)); end if;
  return public.room_append(p_room, me, p_kind, p_data);
end;
$$;

-- leave: the host leaving an open room closes it; while playing the next player in seat order becomes host
create or replace function public.room_leave(p_room uuid) returns boolean
language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); r public.rooms; nxt uuid;
begin
  select * into r from public.rooms where id = p_room;
  if r.id is null then return false; end if;
  update public.room_players set status = 'left' where room = p_room and account = me and status in ('joined', 'invited');
  if not found then return false; end if;
  perform public.room_append(p_room, me, 'leave', '{}'::jsonb);
  if r.host = me then
    select account into nxt from public.room_players where room = p_room and status = 'joined' order by seat limit 1;
    if r.state = 'open' or nxt is null then
      update public.rooms set state = 'closed' where id = p_room;
      perform public.room_append(p_room, me, 'close', '{}'::jsonb);
    else
      update public.rooms set host = nxt where id = p_room;
      perform public.room_append(p_room, me, 'host', jsonb_build_object('account', nxt));
    end if;
  elsif r.state = 'playing' and not exists (select 1 from public.room_players where room = p_room and status = 'joined') then
    update public.rooms set state = 'closed' where id = p_room;
  end if;
  return true;
end;
$$;

-- the room and its events after p_after, for anyone in it
create or replace function public.room_get(p_room uuid, p_after bigint default 0) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.room_member(p_room, false) then return null; end if;
  return public.room_view(p_room, p_after);
end;
$$;

-- what the caller is in: invites waiting (open rooms, the last two hours) and the room they're playing
create or replace function public.my_rooms() returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'invites', coalesce((select jsonb_agg(jsonb_build_object('room', r.id, 'mode', r.mode, 'target', r.target, 'play', r.play,
                 'from', public.holder_name(r.host), 'host', r.host,
                 'with', (select coalesce(jsonb_agg(o.name order by o.seat), '[]'::jsonb) from public.room_players o where o.room = r.id and o.status = 'joined'),
                 'at', rp.at) order by rp.at desc)
               from public.room_players rp join public.rooms r on r.id = rp.room
               where rp.account = auth.uid() and rp.status = 'invited' and r.state = 'open' and rp.at > now() - interval '2 hours'), '[]'::jsonb),
    'room', (select public.room_view(r.id, r.seq) from public.room_players rp join public.rooms r on r.id = rp.room
             where rp.account = auth.uid() and rp.status = 'joined' and r.state in ('open', 'playing') and r.updated > now() - interval '12 hours'
             order by r.updated desc limit 1));
$$;

-- Realtime: room:<id> heard by anyone in the room (invited too, for the lobby), u:<account> by that account only
create or replace function public.room_topic_ok(p_topic text) returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null or p_topic is null then return false; end if;
  if p_topic ~ '^u:[0-9a-f-]{36}$' then return substr(p_topic, 3)::uuid = me; end if;
  if p_topic ~ '^room:[0-9a-f-]{36}$' then
    return exists (select 1 from public.room_players rp where rp.room = substr(p_topic, 6)::uuid and rp.account = me and rp.status <> 'declined');
  end if;
  return false;
end;
$$;
revoke all on function public.room_topic_ok(text) from public, anon;
grant execute on function public.room_topic_ok(text) to authenticated;

drop policy if exists vibegolf_room_listen on realtime.messages;
create policy vibegolf_room_listen on realtime.messages for select to authenticated
  using (realtime.messages.extension = 'broadcast' and public.room_topic_ok((select realtime.topic())));

-- who may call what
revoke all on function public.room_open(text, text, text) from public, anon;
revoke all on function public.room_set(uuid, text, text, text) from public, anon;
revoke all on function public.room_invite(uuid, uuid) from public, anon;
revoke all on function public.room_answer(uuid, boolean) from public, anon;
revoke all on function public.room_tee(uuid, uuid, text) from public, anon;
revoke all on function public.room_start(uuid, jsonb) from public, anon;
revoke all on function public.room_post(uuid, text, jsonb) from public, anon;
revoke all on function public.room_leave(uuid) from public, anon;
revoke all on function public.room_get(uuid, bigint) from public, anon;
revoke all on function public.my_rooms() from public, anon;
grant execute on function public.room_open(text, text, text), public.room_set(uuid, text, text, text), public.room_invite(uuid, uuid),
  public.room_answer(uuid, boolean), public.room_tee(uuid, uuid, text), public.room_start(uuid, jsonb), public.room_post(uuid, text, jsonb),
  public.room_leave(uuid), public.room_get(uuid, bigint), public.my_rooms() to authenticated;

-- room_post: check the reaction's name before the rate limit (a bad name was let through when the limit was hit)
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
    if coalesce(p_data->>'r', '') not in ('nice', 'putt', 'unlucky', 'wow', 'ha', 'gg') then raise exception 'bad reaction'; end if;
    if (select count(*) from public.room_events e where e.room = p_room and e.account = me and e.kind = 'react' and e.at > now() - interval '10 seconds') >= 3 then return null; end if;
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

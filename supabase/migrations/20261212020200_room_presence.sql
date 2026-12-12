-- Room presence: who in the room has a device connected right now (the column on the course shows it). Anyone in the
-- room may hear presence on room:<id>; only a joined player may track themselves there.
create or replace function public.room_track_ok(p_topic text) returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null or p_topic is null or p_topic !~ '^room:[0-9a-f-]{36}$' then return false; end if;
  return exists (select 1 from public.room_players rp where rp.room = substr(p_topic, 6)::uuid and rp.account = me and rp.status = 'joined');
end;
$$;
revoke all on function public.room_track_ok(text) from public, anon;
grant execute on function public.room_track_ok(text) to authenticated;

drop policy if exists vibegolf_room_listen on realtime.messages;
create policy vibegolf_room_listen on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('broadcast', 'presence') and public.room_topic_ok((select realtime.topic())));
drop policy if exists vibegolf_room_track on realtime.messages;
create policy vibegolf_room_track on realtime.messages for insert to authenticated
  with check (realtime.messages.extension = 'presence' and public.room_track_ok((select realtime.topic())));

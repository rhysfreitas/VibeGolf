-- Supabase's default privileges grant EXECUTE on new functions to anon and authenticated directly, so `revoke ...
-- from public` in the accounts migration left two helpers callable from outside. The trigger function is never
-- called through the API; is_owner() is read by the records policy, so signed-in users keep it.
revoke execute on function public.players_share_follow() from anon, authenticated;
revoke execute on function public.is_owner() from anon;

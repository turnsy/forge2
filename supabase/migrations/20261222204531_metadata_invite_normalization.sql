-- Use the same normalization as request_coach_link across installations.
-- Narrow invite-code lookup is needed before a pending relationship exists.
create or replace function public.get_metadata_invite_fields(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare cid uuid; result jsonb;
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and role='athlete' and deleted_at is null) then raise exception 'Only athletes can view intake'; end if;
  select id into cid from public.profiles where invite_code=public.normalize_invite_code(p_code) and role='coach' and deleted_at is null;
  if cid is null then raise exception 'Invalid invite code'; end if;
  select jsonb_build_object('fields',coalesce(jsonb_agg(definition || jsonb_build_object('id',id,'coach_id',coach_id,'version',version) order by (definition->>'position')::int,created_at),'[]')) into result
  from public.athlete_metadata_fields where coach_id=cid and not (definition->>'archived')::boolean;
  return result;
end;
$$;
revoke all on function public.get_metadata_invite_fields(text) from public, anon;
grant execute on function public.get_metadata_invite_fields(text) to authenticated;

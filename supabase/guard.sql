-- Apply once to a project with verified-email signup enabled.
create schema if not exists reframe_private;
revoke all on schema reframe_private from public,anon,authenticated;
create table reframe_private.founder(email text primary key);
revoke all on reframe_private.founder from public,anon,authenticated;
create function reframe_private.enforce_invite() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from reframe_private.founder where email=lower(new.email)) then return new; end if;
 if not exists(select 1 from public.invites i where i.token::text=new.raw_user_meta_data->>'invite'
 and not i.revoked and i.claimed is null and (i.expires is null or i.expires>now())
 and (i.email is null or lower(trim(i.email))=lower(new.email))) then
 raise exception 'Invitation required'; end if;
 return new;
end $$;
create trigger reframe_signup before insert on auth.users for each row execute function reframe_private.enforce_invite();
create function reframe_private.activate_founder() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.email_confirmed_at is not null and exists(select 1 from reframe_private.founder where email=lower(new.email))
 and not exists(select 1 from public.members where role='admin') then
 insert into public.members(uid,name,role) values(new.id,'RE:FRAME','admin') on conflict(uid) do nothing;
 end if;
 return new;
end $$;
create trigger reframe_verified after insert or update of email_confirmed_at on auth.users for each row execute function reframe_private.activate_founder();
revoke execute on function public.allowed(text),public.owns(uuid),public.is_team(uuid),public.has_invite(uuid,uuid),public.artist_for_invite(uuid),public.record_visit(uuid),public.team_media(text),public.can_comment(uuid) from public,anon;
grant execute on function public.allowed(text),public.owns(uuid),public.is_team(uuid),public.artist_for_invite(uuid),public.record_visit(uuid),public.team_media(text),public.can_comment(uuid) to authenticated;
revoke execute on function public.has_invite(uuid,uuid) from authenticated;
grant execute on function public.showcase(uuid,uuid),public.invite_info(uuid) to anon,authenticated;

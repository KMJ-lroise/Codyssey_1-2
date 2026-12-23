create table reframe_private.profiles(
 uid uuid primary key references auth.users on delete cascade,
 handle text unique, nickname text not null, full_name text not null
);
revoke all on reframe_private.profiles from public,anon,authenticated;

create function public.register_artist(login_id text, nickname_input text, real_name text, invitation uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); mail text; alias_id text:=lower(trim(login_id));
begin
 select lower(email) into mail from auth.users where id=actor and email_confirmed_at is not null;
 if mail is null or alias_id is null or (alias_id<>mail and alias_id !~ '^[a-z0-9가-힣_.-]{3,32}$')
 or coalesce(length(trim(nickname_input)),0) not between 1 and 24 or coalesce(length(trim(real_name)),0) not between 1 and 60 then raise exception 'invalid'; end if;
 if invitation is not null then
  if public.claim_invitation(invitation,real_name,true) <> 'member' then raise exception 'invalid';end if;
 end if;
 if not exists(select 1 from public.members where uid=actor and role in ('admin','pending','member')) then raise exception 'invite_required'; end if;
 insert into reframe_private.profiles values(actor,nullif(alias_id,mail),trim(nickname_input),trim(real_name));
end $$;
revoke all on function public.register_artist from public,anon;
grant execute on function public.register_artist to authenticated;

create function public.artist_login_email(handle_input text) returns text language sql security definer set search_path='' as $$
 select u.email::text from reframe_private.profiles p join auth.users u on u.id=p.uid where p.handle=lower(trim(handle_input))
$$;
revoke all on function public.artist_login_email from public,anon,authenticated;
grant execute on function public.artist_login_email to service_role;

create function reframe_private.byline() returns trigger language plpgsql security definer set search_path='' as $$
declare author_name text;
begin
 select nickname into author_name from reframe_private.profiles where uid=new.owner;
 new.body=(new.body-'byline')||jsonb_strip_nulls(jsonb_build_object('byline',author_name));
 return new;
end $$;
create trigger set_byline before insert or update on public.records for each row execute function reframe_private.byline();
create or replace function public.showcase(artist uuid, wanted uuid default null) returns table(id uuid,body jsonb)
language sql security definer stable set search_path='' as $$
 with candidates as (
 select r.*,case when public.is_team(r.id) then 3
 when public.allowed('read') or public.has_invite(r.owner,r.id) then 2 else 1 end as rank
 from public.records r where (artist is not null and r.owner=artist or artist is null and public.is_team(r.id))
 and (wanted is null or r.id=wanted)
 ), visible as (
 select * from candidates c where c.rank=3 or
 ((c.body->>'access'='전체 공개' or (c.body->>'access'='초대 공개' and c.rank>=2))
 and coalesce(nullif(c.body->>'starts','')::timestamptz,'-infinity')<=now()
 and coalesce(nullif(c.body->>'ends','')::timestamptz,'infinity')>now())
 )
 select v.id,jsonb_build_object('id',v.id,'byline',(select nickname from reframe_private.profiles where uid=v.owner),'kind',v.kind,'entries',case when v.rank=3 then coalesce((select jsonb_agg(jsonb_build_object('id',e->>'id','name',e->>'name','teamVideo',true,'link',e->>'link','video',e->>'video')) from jsonb_array_elements(v.body->'entries') e where e->>'teamVideo'='true'),'[]'::jsonb) else '[]'::jsonb end,'title','제목 비공개','date','','category','작품','score','미평가') ||
 coalesce((select jsonb_object_agg(f.key,f.value) from jsonb_each(v.body) f
 where jsonb_typeof(f.value)='string' and f.key in ('title','date','category','text','score','tags','참여 인원','감독·작가','감상 장소','한 줄 감상평','담당 역할','사용 프로그램','사용 장비','영상 길이','제작 완료일','작품 소개','인상 깊었던 장면·문장','창작에 참고할 점','film','cover','finalFile') and (f.key not in ('cover','finalFile') or split_part(f.value#>>'{}','/',1)=v.owner::text)
 and case v.body->'fields'->>f.key when '공개' then true when '초대' then v.rank>=2 when '공동 작업' then v.rank=3 else false end),'{}'::jsonb)
 from visible v
$$;
create function public.registration_status(login_id text,invitation uuid default null) returns text language sql security definer set search_path='' as $$
select case
 when exists(select 1 from reframe_private.profiles where uid=auth.uid()) then 'registered'
 when not exists(select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null and
 ((invitation is null and exists(select 1 from public.members m where m.uid=u.id and m.role in('admin','pending','member'))) or
 exists(select 1 from public.invites i where i.token=invitation and i.mode='member' and not i.revoked and i.claimed is null and (i.expires is null or i.expires>now()) and (i.email is null or lower(trim(i.email))=lower(u.email))))) then 'invite'
 when exists(select 1 from reframe_private.profiles where handle=lower(trim(login_id))) then 'taken'
 else 'ok' end
$$;
revoke all on function public.registration_status from public,anon;
grant execute on function public.registration_status to authenticated;

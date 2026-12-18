begin;
alter table public.invites add column issuer uuid not null default auth.uid() references auth.users;
alter table public.invites add column only_record uuid references public.records on delete cascade;
grant insert(only_record) on public.invites to authenticated;
create or replace function public.has_invite(artist uuid,r uuid) returns boolean language sql security definer stable set search_path='' as $$
 select exists(select 1 from public.invites i where i.issuer=artist and i.mode='guest' and i.claimed=auth.uid() and not i.revoked
 and (i.only_record is null or i.only_record=r) and (i.expires is null or i.expires>now()))
$$;
create function public.artist_for_invite(code uuid) returns uuid language sql security definer stable set search_path='' as $$
 select issuer from public.invites where token=code and claimed=auth.uid() and not revoked and (expires is null or expires>now())
$$;
create function public.before_signup(event jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.invites i where i.token::text=event->'user'->'user_metadata'->>'invite'
 and not i.revoked and i.claimed is null and (i.expires is null or i.expires>now())
 and (i.email is null or lower(trim(i.email))=lower(event->'user'->>'email'))) then
 return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Valid invitation required'));
 end if;
 return '{}'::jsonb;
end $$;
revoke execute on function public.before_signup(jsonb) from public,anon,authenticated;
grant execute on function public.before_signup(jsonb) to supabase_auth_admin;
create function public.record_visit(r uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into public.visits(visitor,name,ip,record_id)
 select auth.uid(),v.name,nullif(current_setting('request.headers',true),'')::jsonb->>'cf-connecting-ip',r from public.visits v
 where visitor=auth.uid() and record_id is null and exists(select 1 from public.records x where x.id=r and public.has_invite(x.owner,r))
 order by v.at desc limit 1;
end $$;
commit;
create function public.showcase(artist uuid, wanted uuid default null) returns table(id uuid,body jsonb)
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
 select v.id,jsonb_build_object('id',v.id,'kind',v.kind,'entries',case when v.rank=3 then coalesce((select jsonb_agg(jsonb_build_object('id',e->>'id','name',e->>'name','teamVideo',true,'link',e->>'link','video',e->>'video')) from jsonb_array_elements(v.body->'entries') e where e->>'teamVideo'='true'),'[]'::jsonb) else '[]'::jsonb end,'title','제목 비공개','date','','category','작품','score','미평가') ||
 coalesce((select jsonb_object_agg(f.key,f.value) from jsonb_each(v.body) f
 where jsonb_typeof(f.value)='string' and f.key in ('title','date','category','text','score','tags','참여 인원','감독·작가','감상 장소','한 줄 감상평','담당 역할','사용 프로그램','사용 장비','영상 길이','제작 완료일','작품 소개','인상 깊었던 장면·문장','창작에 참고할 점','film')
 and case v.body->'fields'->>f.key when '공개' then true when '초대' then v.rank>=2 when '공동 작업' then v.rank=3 else false end),'{}'::jsonb)
 from visible v
$$;

create function public.team_media(path text) returns boolean language sql security definer stable set search_path='' as $$
select exists(select 1 from public.records r, lateral jsonb_array_elements(r.body->'entries') e where
public.is_team(r.id) and split_part(path,'/',1)=r.owner::text and e->>'video'=path and e->>'teamVideo'='true')
$$;
create policy team_media on storage.objects for select to authenticated using(bucket_id='media' and public.team_media(name));
create function public.can_comment(r uuid) returns boolean language sql security definer stable set search_path='' as $$
 select public.allowed('feedback') and exists(select 1 from public.records x where x.id=r and exists(select 1 from public.showcase(x.owner,r)))
$$;
create policy own_public_notes on public.feedback for select using(author=auth.uid() and public.can_comment(record_id));
create policy new_public_note on public.feedback for insert with check(author=auth.uid() and version_id=record_id and public.can_comment(record_id));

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
 select v.id,jsonb_build_object('id',v.id,'kind',v.kind,'entries',case when v.rank=3 then coalesce((select jsonb_agg(jsonb_build_object('id',e->>'id','name',e->>'name','teamVideo',true,'link',e->>'link','video',e->>'video')) from jsonb_array_elements(v.body->'entries') e where e->>'teamVideo'='true'),'[]'::jsonb) else '[]'::jsonb end,'title','제목 비공개','date','','category','작품','score','미평가') ||
 coalesce((select jsonb_object_agg(f.key,f.value) from jsonb_each(v.body) f
 where jsonb_typeof(f.value)='string' and f.key in ('title','date','category','text','score','tags','참여 인원','감독·작가','감상 장소','한 줄 감상평','담당 역할','사용 프로그램','사용 장비','영상 길이','제작 완료일','작품 소개','인상 깊었던 장면·문장','창작에 참고할 점','film','cover','finalFile') and (f.key not in ('cover','finalFile') or split_part(f.value#>>'{}','/',1)=v.owner::text)
 and case v.body->'fields'->>f.key when '공개' then true when '초대' then v.rank>=2 when '공동 작업' then v.rank=3 else false end),'{}'::jsonb)
 from visible v
$$;


create function public.shared_asset(path text) returns boolean language sql security definer stable set search_path='' as $$
select exists(select 1 from public.records r where r.owner::text=split_part(path,'/',1)
and path in (r.body->>'cover',r.body->>'finalFile') and exists(select 1 from public.showcase(r.owner,r.id) x where path in (x.body->>'cover',x.body->>'finalFile')))
$$;
revoke execute on function public.shared_asset(text) from public;
grant execute on function public.shared_asset(text) to anon,authenticated;
create policy published_asset on storage.objects for select to anon,authenticated using(bucket_id='media' and public.shared_asset(name));

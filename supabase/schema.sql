-- Run once in an empty Supabase project.
begin;
create table public.members(
 uid uuid primary key references auth.users on delete cascade, name text not null,
 role text not null default 'pending' check(role in ('admin','pending','member','blocked')),
 rights text[] not null default '{}'
);
create table public.records(
 id uuid primary key, owner uuid not null references auth.users on delete cascade,
 kind text not null check(kind in ('reviews','projects')), body jsonb not null,
 check(body->>'kind'=kind and body->>'id'=id::text),
 check(length(trim(body->>'title'))>0 and length(trim(body->>'text'))>0)
);
create index records_owner on records(owner,kind);
create table public.invites(
 token uuid primary key default gen_random_uuid(), mode text not null check(mode in ('member','guest')),
 email text, expires timestamptz, claimed uuid references auth.users on delete cascade, revoked boolean default false not null
);
create table public.visits(
 id uuid primary key default gen_random_uuid(), visitor uuid references auth.users on delete cascade,
 name text, at timestamptz default now(), record_id uuid, ip text
);
create table public.team(
 record_id uuid references records on delete cascade, member_id uuid references members on delete cascade,
 primary key(record_id,member_id)
);
create table public.feedback(
 id uuid primary key default gen_random_uuid(), record_id uuid references records on delete cascade,
 version_id uuid not null, author uuid not null default auth.uid() references members on delete cascade,
 text text not null check(length(trim(text)) between 1 and 4000), created timestamptz default now(),
 read boolean not null default false,state text not null default '검토 중' check(state in ('검토 중','제안 참고','수정 사항 반영'))
);
alter table members enable row level security;
alter table records enable row level security;
alter table invites enable row level security;
alter table visits enable row level security;
alter table team enable row level security;
alter table feedback enable row level security;
revoke all on members,records,invites,visits,team,feedback from anon,authenticated;
grant select,update(role,rights) on members to authenticated;
grant select,insert,update,delete on records to authenticated;
grant select,insert(mode,email,expires),update(revoked) on invites to authenticated;
grant select on visits to authenticated;
grant select,insert,delete on team to authenticated;
grant select,insert(record_id,version_id,text),update(read,state) on feedback to authenticated;
create function public.allowed(cap text) returns boolean language sql security definer stable set search_path='' as $$
 select exists(select 1 from public.members where uid=auth.uid() and
 (role='admin' or (role='member' and cap<>'admin' and cap=any(rights))))
$$;
create policy self on members for select using(uid=auth.uid() or allowed('admin') or (role='member' and allowed('write')));
create policy admin on members for update using(allowed('admin') and uid<>auth.uid()) with check(role<>'admin');
create policy admin on invites using(allowed('admin')) with check(allowed('admin'));
create policy admin on visits for select using(allowed('admin') and at>now()-interval '90 days');
create policy mine on records using(owner=auth.uid() and allowed('write')) with check(owner=auth.uid() and allowed('write'));
create function public.owns(r uuid) returns boolean language sql security definer stable set search_path='' as $$
 select public.allowed('write') and exists(select 1 from public.records where id=r and owner=auth.uid())
$$;
create policy owner on team using(owns(record_id)) with check(owns(record_id));
create policy assigned on team for select using(member_id=auth.uid() and allowed('team'));
create function public.is_team(r uuid) returns boolean language sql security definer stable set search_path='' as $$
 select public.allowed('team') and exists(select 1 from public.team where record_id=r and member_id=auth.uid())
$$;
create policy view_notes on feedback for select using(owns(record_id) or is_team(record_id));
create policy mark_notes on feedback for update using(owns(record_id));
create policy add_notes on feedback for insert with check(author=auth.uid() and (owns(record_id) or is_team(record_id)));
create function public.claim_invitation(code uuid, display_name text, agreed boolean) returns text
language plpgsql security definer set search_path='' as $$
declare v public.invites; mail text; actor uuid:=auth.uid();
begin
 if actor is null or agreed is not true or coalesce(length(trim(display_name)),0) not between 1 and 60 then raise exception 'invalid';end if;
 select lower(email) into mail from auth.users where id=actor and email_confirmed_at is not null;
 if mail is null then raise exception 'email';end if;
 update public.invites set claimed=actor where token=code and not revoked and (expires is null or expires>now())
 and (email is null or lower(trim(email))=mail) and (claimed is null or (mode='guest' and claimed=actor))
 returning * into v;
 if not found then raise exception 'expired';end if;
 if v.mode='member' then insert into public.members(uid,name) values(actor,trim(display_name)) on conflict do nothing; end if;
 insert into public.visits(visitor,name,ip) values(actor,display_name,current_setting('request.headers',true)::jsonb->>'cf-connecting-ip');
 return v.mode;
end $$;
create function public.invite_info(code uuid) returns table(mode text,expires timestamptz) language sql security definer stable set search_path='' as $$
 select mode,expires from public.invites where token=code and not revoked and (expires is null or expires>now()) and (claimed is null or mode='guest')
$$;
-- Only text fields selected by the owner may cross the private boundary.
revoke execute on function public.claim_invitation(uuid,text,boolean) from public,anon;
grant execute on function public.claim_invitation(uuid,text,boolean) to authenticated;
insert into storage.buckets(id,name,public) values('media','media',false);
create policy media_owner on storage.objects for all to authenticated using(bucket_id='media' and split_part(name,'/',1)=auth.uid()::text and allowed('write')) with check(bucket_id='media' and split_part(name,'/',1)=auth.uid()::text and allowed('write'));
commit;

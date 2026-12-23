-- Remove access to feedback on a version as soon as that version is unshared.
create or replace function public.can_review_version(r uuid, v uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.is_team(r) and (r=v or exists(
 select 1 from public.records x cross join lateral jsonb_array_elements(x.body->'entries') e
 where x.id=r and e->>'id'=v::text and e->'teamVideo'='true'::jsonb))
$$;
revoke execute on function public.can_review_version(uuid,uuid) from public,anon;
grant execute on function public.can_review_version(uuid,uuid) to authenticated;
alter policy view_notes on public.feedback using (public.owns(record_id) or public.can_review_version(record_id,version_id));
alter policy add_notes on public.feedback with check (author=auth.uid() and (public.owns(record_id) or public.can_review_version(record_id,version_id)));
alter policy own_public_notes on public.feedback using (author=auth.uid() and version_id=record_id and public.can_comment(record_id));
create index if not exists feedback_record_time on public.feedback(record_id,created);

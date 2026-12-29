-- Company research times out: it checked every found company one at a time against every company
-- already contacted (about 33 ms each). With about 1,500 contacted companies, a page of 100 took
-- 3.3 to 3.9 seconds, and the research worker's database role is limited to 3. The timeout rolled
-- back, so the page never advanced and every run repeated it.
-- The known company names are now read once per call, for both the search and the reserve step.
-- The paid step ("complete") keeps its full check of name, website and email.
-- This patches the LIVE function text in place (the live database differs from the repo) and fails
-- closed: if any expected text is missing it raises and nothing changes. Budgets, hours and caps are untouched.
create or replace function olympiad_private.outreach_known_company_keys() returns table(known_key text) language sql stable security invoker set search_path='' as $$
 select e.company_key from olympiad_private.outreach_exclusions e
 union select olympiad_private.outreach_company_key(t.company_name) from public.teams t
 union select olympiad_private.outreach_company_key(r.business_name) from public.returning_team_accounts r
 union select olympiad_private.outreach_company_key(p.company_name) from public.organizer_prospects p
 union select q.company_key from olympiad_private.outreach_candidates q
$$;
revoke all on function olympiad_private.outreach_known_company_keys() from public,anon,authenticated;

do $patch$
declare src text;old text;replacement text;
begin
 src=pg_get_functiondef('olympiad_outreach_worker.apollo(text,text,jsonb)'::regprocedure);

 old=$old$  for x in select value from jsonb_array_elements(p_data->'people') loop
   if coalesce(x->>'id','')<>'' and coalesce(x->'organization'->>'name','')<>'' and x->>'has_email'='true'
   and not olympiad_private.outreach_excluded(x->'organization'->>'name','','')
   and not exists(select 1 from olympiad_private.outreach_candidates where company_key=olympiad_private.outreach_company_key(x->'organization'->>'name')) then
    insert into olympiad_private.outreach_apollo_people(person_id,company,company_key) values(x->>'id',x->'organization'->>'name',olympiad_private.outreach_company_key(x->'organization'->>'name')) on conflict do nothing;
   end if;
  end loop;
$old$;
 replacement=$new$  with known as materialized (select k.known_key from olympiad_private.outreach_known_company_keys() k where k.known_key is not null),
  found as materialized (select e.person->>'id' found_id,e.person->'organization'->>'name' found_name,olympiad_private.outreach_company_key(e.person->'organization'->>'name') found_key,e.place
   from jsonb_array_elements(p_data->'people') with ordinality e(person,place)
   where coalesce(e.person->>'id','')<>'' and coalesce(e.person->'organization'->>'name','')<>'' and e.person->>'has_email'='true')
  insert into olympiad_private.outreach_apollo_people(person_id,company,company_key)
  select f.found_id,f.found_name,f.found_key from found f where not exists(select 1 from known where known.known_key=f.found_key) order by f.place on conflict do nothing;
$new$;
 if (length(src)-length(replace(src,old,'')))/length(old)<>1 then raise exception 'Apollo search source changed; company check patch not applied';end if;
 src=replace(src,old,replacement);

 old=$old$from olympiad_private.outreach_apollo_people where state='pending' and not olympiad_private.outreach_excluded(company,'','') and not exists(select 1 from olympiad_private.outreach_candidates existing_candidate where existing_candidate.company_key=outreach_apollo_people.company_key) and$old$;
 replacement=$new$from olympiad_private.outreach_apollo_people where state='pending' and not exists(select 1 from olympiad_private.outreach_known_company_keys() known where known.known_key=outreach_apollo_people.company_key) and$new$;
 if (length(src)-length(replace(src,old,'')))/length(old)<>1 then raise exception 'Apollo reserve source changed; company check patch not applied';end if;
 src=replace(src,old,replacement);
 execute src;
end $patch$;

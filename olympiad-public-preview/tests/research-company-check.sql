-- Run only in an explicit rollback transaction after 20261229030000_research_company_check.sql.
-- Checks that a full page of 100 people finishes inside the 3 second limit of the research role, that known
-- companies are still skipped by every source, and that the page advances.
begin;
do $$declare k text=repeat('test',16);lease uuid=gen_random_uuid();people jsonb;before integer;started timestamptz;r jsonb;n integer;begin
 update olympiad_private.outreach_cloud_mailbox set worker_key_hash=encode(extensions.digest(k,'sha256'),'hex') where id;
 update olympiad_private.outreach_apollo_config set lease_id=lease,lease_until=now()+interval '4 minutes',page=43 where id;
 select count(*) into before from olympiad_private.outreach_apollo_people;
 insert into olympiad_private.outreach_exclusions(company_key,reason) values('rollbackexcludedco','test');
 select jsonb_agg(jsonb_build_object('id','rollback-'||g,'has_email',true,'organization',jsonb_build_object('name','Rollback Research Co '||g))) into people from generate_series(1,95) g;
 people=people||jsonb_build_array(
  jsonb_build_object('id','rollback-excluded','has_email',true,'organization',jsonb_build_object('name','Rollback Excluded, Co.')),
  jsonb_build_object('id','rollback-prospect','has_email',true,'organization',jsonb_build_object('name',(select upper(company_name) from public.organizer_prospects limit 1))),
  jsonb_build_object('id','rollback-past','has_email',true,'organization',jsonb_build_object('name',(select business_name from public.returning_team_accounts limit 1))),
  jsonb_build_object('id','rollback-noemail','has_email',false,'organization',jsonb_build_object('name','Rollback No Email')),
  jsonb_build_object('id','rollback-repeat','has_email',true,'organization',jsonb_build_object('name','Rollback Research Co. 1')));
 started=clock_timestamp();
 perform public.organizer_apollo_worker(k,'search_results',jsonb_build_object('lease_id',lease,'people',people));
 if clock_timestamp()-started>interval '1.5 seconds' then raise exception 'Search step still too slow: %',clock_timestamp()-started;end if;
 raise notice 'search step: %',clock_timestamp()-started;
 select count(*)-before into n from olympiad_private.outreach_apollo_people;
 if n<>95 then raise exception 'Expected 95 new companies, found %',n;end if;
 if exists(select 1 from olympiad_private.outreach_apollo_people where person_id in ('rollback-excluded','rollback-prospect','rollback-past','rollback-noemail','rollback-repeat')) then raise exception 'A known company was queued';end if;
 if (select page from olympiad_private.outreach_apollo_config where id)<>44 then raise exception 'Page did not advance';end if;
 started=clock_timestamp();
 perform count(*) from olympiad_private.outreach_apollo_people p where p.state='pending' and not exists(select 1 from olympiad_private.outreach_known_company_keys() known where known.known_key=p.company_key);
 if clock_timestamp()-started>interval '1.5 seconds' then raise exception 'Reserve check still too slow';end if;
end $$;
select 'Research company check passed; all test changes rolled back' as result;
rollback;

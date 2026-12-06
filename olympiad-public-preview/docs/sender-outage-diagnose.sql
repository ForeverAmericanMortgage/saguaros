-- Read-only diagnostics. Run as an authorized database operator. Results include
-- company names and function definitions; handle privately. No credentials selected.
select jobid, jobname, schedule, active from cron.job order by jobid;
select jobid, status, return_message, start_time from cron.job_run_details where start_time > now()-interval '3 days' order by start_time desc limit 40;
-- pg_net does not retain the request URL here. Inspect response bodies privately;
-- they may include information returned by other jobs.
select id, status_code, timed_out, error_msg, content, created from net._http_response order by created desc limit 40;
select id, enabled, followups_enabled, review_required, review_released, start_on, last_attempt_at, last_error from olympiad_private.outreach_daily_config;
select paused, credential is not null as has_credential, last_polled_at, last_error from olympiad_private.outreach_cloud_mailbox;
select state, count(*), min(created_at), max(created_at) from olympiad_private.outreach_send_attempts group by state;
select local_day, step, state, count(*) from olympiad_private.outreach_send_attempts where local_day >= date '2026-11-09' group by 1,2,3 order by 1,2,3;
with flags as (
 select q.created_at, q.research->>'checked_at' as checked_at,
 q.research->>'send_policy' is distinct from 'weekday50-2026-10-21' as wrong_policy,
 q.copy_reviewed is not true as not_reviewed,
 not exists(select 1 from olympiad_private.outreach_gmail_drafts z where z.candidate_id=q.id and z.export_state='ready') as no_ready_draft,
 not exists(select 1 from olympiad_private.outreach_gmail_drafts z where z.candidate_id=q.id and z.approved_hash is not null) as no_approval,
 not exists(select 1 from olympiad_private.outreach_gmail_drafts z where z.candidate_id=q.id and z.export_state='ready' and z.approved_hash is not null and z.approved_hash=z.content_hash) as no_matching_ready_approval,
 coalesce((q.research->>'checked_at')::timestamptz >= now()-interval '30 days',false) is not true as stale_or_missing,
 olympiad_private.outreach_excluded(q.company,q.domain,q.email) as excluded
 from olympiad_private.outreach_candidates q where q.state='ready'
)
select wrong_policy,not_reviewed,no_ready_draft,no_approval,no_matching_ready_approval,stale_or_missing,excluded,count(*),min(created_at),max(created_at),min(checked_at),max(checked_at) from flags group by 1,2,3,4,5,6,7 order by count(*) desc;
with flags as (
 select x.id,x.company_name,x.next_follow_up,
 x.event_year is distinct from 2027 as wrong_year,
 x.status is distinct from 'sent' as wrong_status,
 x.opted_out is not false as opted_out,
 x.last_reply_at is not null as replied,
 x.next_follow_up is null or x.next_follow_up > (now() at time zone 'America/Phoenix')::date as not_due,
 coalesce(x.last_contact_at <= now()-interval '7 days',false) is not true as contact_too_recent_or_missing,
 coalesce(x.draft_body,'')='' as missing_body,
 coalesce(olympiad_private.approved_followup_copy(x.contact_name,x.draft_body),false) is not true as copy_not_approved,
 coalesce(olympiad_private.followup_contact_ready(x.id),false) is not true as contact_not_ready,
 not exists(select 1 from olympiad_private.outreach_gmail_drafts z where z.prospect_id=x.id and z.step='followup' and z.export_state='ready' and z.approved_hash is not null and z.approved_hash=z.content_hash) as draft_not_approved,
 exists(select 1 from olympiad_private.outreach_exclusions e where e.company_key=olympiad_private.outreach_company_key(x.company_name) or e.domain=x.company_domain) as excluded,
 exists(select 1 from public.organizer_prospect_messages m where m.prospect_id=x.id and m.step='followup') as followup_message,
 exists(select 1 from olympiad_private.outreach_send_attempts a where a.prospect_id=x.id and a.step='followup' and a.state<>'cancelled') as followup_attempt
 from public.organizer_prospects x where x.event_year=2027 and x.status='sent' and x.next_follow_up <= (now() at time zone 'America/Phoenix')::date
)
select * from flags order by company_name;
-- Recorded intros with no follow-up, grouped by relevant current tracker gates.
select p.status,p.opted_out,p.last_reply_at is not null as replied,
 p.next_follow_up is not null and p.next_follow_up <= (now() at time zone 'America/Phoenix')::date as due,
 olympiad_private.followup_contact_ready(p.id) as contact_ready,count(*)
from public.organizer_prospects p where p.event_year=2027
 and exists(select 1 from public.organizer_prospect_messages m where m.prospect_id=p.id and m.step='initial' and m.occurred_at<=now()-interval '7 days')
 and not exists(select 1 from public.organizer_prospect_messages m where m.prospect_id=p.id and m.step='followup')
group by 1,2,3,4,5 order by count(*) desc;
select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as arguments,pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where (n.nspname='olympiad_outreach_worker' and p.proname in ('daily','outreach_cloud_worker','apollo_worker'))
 or (n.nspname='olympiad_private' and p.proname in ('followup_contact_ready','approved_followup_copy'))
 or (n.nspname='public' and p.proname in ('organizer_cloud_worker','organizer_daily_worker','organizer_apollo_worker'))
order by 1,2,3;

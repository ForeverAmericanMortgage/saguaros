-- Read-only. Paste into the Supabase SQL editor for project qbqnbwknywkfqnblagsa. Selects no secrets.
-- 1) Research gate: lifetime credits vs budget (root cause if used_lifetime >= credit_budget).
select c.enabled, c.credit_budget, c.remaining, c.checked_at, c.last_error, c.lease_until,
       (c.credential is not null) as has_key,
       (select coalesce(sum(coalesce(actual_credits,reserved_credits)),0) from olympiad_private.outreach_apollo_batches) as used_lifetime,
       (select coalesce(sum(coalesce(actual_credits,reserved_credits)),0) from olympiad_private.outreach_apollo_batches where local_day >= date '2026-11-19') as used_this_cycle,
       (select count(*) from olympiad_private.outreach_apollo_batches where state<>'complete') as uncertain_batches,
       (select max(local_day) from olympiad_private.outreach_apollo_batches) as last_batch_day
from olympiad_private.outreach_apollo_config c;
-- 2) Why the 111 queued intros are not claimable.
select (q.research->>'send_policy')='weekday50-2026-10-21' as policy_ok, q.copy_reviewed,
       g.export_state, g.approved_hash is not null as approved, g.approved_hash=g.content_hash as hash_ok,
       (q.research->>'checked_at')::timestamptz >= now()-interval '30 days' as fresh,
       olympiad_private.outreach_excluded(q.company,q.domain,q.email) as excluded, count(*)
from olympiad_private.outreach_candidates q left join olympiad_private.outreach_gmail_drafts g on g.candidate_id=q.id
where q.state='ready' group by 1,2,3,4,5,6,7 order by count(*) desc;
-- 3) Why the 20 due bumps are not claimable.
select x.company_name, x.next_follow_up, x.last_contact_at <= now()-interval '7 days' as seven_days,
       olympiad_private.followup_contact_ready(x.id) as contact_ready,
       olympiad_private.approved_followup_copy(x.contact_name,x.draft_body) as copy_ok,
       z.export_state, z.approved_hash is not null and z.approved_hash=z.content_hash as draft_approved,
       x.opted_out, x.last_reply_at is not null as replied
from public.organizer_prospects x left join olympiad_private.outreach_gmail_drafts z on z.prospect_id=x.id and z.step='followup'
where x.event_year=2027 and x.status='sent' and x.next_follow_up <= (now() at time zone 'America/Phoenix')::date
order by x.next_follow_up;
-- 4) Switches.
select enabled, followups_enabled, review_required, review_released, last_error from olympiad_private.outreach_daily_config;

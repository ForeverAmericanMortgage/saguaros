-- Follow-up email: name the event date instead of "isn't until next year", which is wrong from January 1, 2027.
-- Run AFTER the matching website release is live, on the Olympiad project only. Safe to run twice.
-- Sends nothing itself. The sender only sends follow-ups whose text matches approved_followup_copy.
begin;
create or replace function olympiad_private.approved_followup_copy(p_name text,p_body text) returns boolean language sql immutable set search_path='' as $fn$
select split_part(replace(trim(p_body),E'\r\n',E'\n'),E'\n\nSean Caldwell',1) = ($copy$Hey $copy$ || split_part(trim(p_name),' ',1) || $copy$,

Just wanted to bump this thread back up to the top. As a business owner, I know a lot of this stuff can get lost in the sauce. The event is Friday, April 16, 2027 at Scottsdale Stadium, and we always try to get a head start by introducing what it is and seeing if it might be a good fit.

Would love to steal five minutes of your time, share a little about what we do in the community, and explain why you guys might enjoy joining us. Ultimately, the event itself is a thank-you for helping support kids less fortunate than us right here in our community.

Would you have a few minutes to connect?$copy$)
and p_body like '%Olympiad Chairman, The Saguaros%'
and regexp_replace(split_part(replace(trim(p_body),E'\r\n',E'\n'),E'\n\nSean Caldwell',2),'[[:space:]]','','g') in (
'OlympiadChairman,TheSaguaros602-388-0896www.saguaros.com4400N.ScottsdaleRd.,Ste9-725,Scottsdale,AZ85251',
'OlympiadChairman,TheSaguaros602-388-0896www.saguaros.com4400N.ScottsdaleRd.,Ste9-725,Scottsdale,AZ85251scottsdaleolympiad.comReply''nothanks''andI''lltakeyouoffmylist.');
$fn$;
revoke all on function olympiad_private.approved_followup_copy(text,text) from public,anon,authenticated;

do $migrate$
declare
 old_line constant text:=$t$Even though the event isn’t until next year, we always try to get a head start by introducing what it is and seeing if it might be a good fit.$t$;
 new_line constant text:=$t$The event is Friday, April 16, 2027 at Scottsdale Stadium, and we always try to get a head start by introducing what it is and seeing if it might be a good fit.$t$;
begin
 -- Same lock the sender takes, so no draft changes while a send is being recorded.
 perform 1 from olympiad_private.outreach_daily_config where id for update;

 -- Follow-ups stored with introductions that have not gone out yet.
 update olympiad_private.outreach_candidates set followup_body=replace(followup_body,old_line,new_line)
  where state<>'sent' and strpos(followup_body,old_line)>0;

 -- Follow-ups waiting in the tracker. Only the standard text: a hand-edited draft is left alone and stays unapproved.
 update public.organizer_prospects p set draft_body=replace(p.draft_body,old_line,new_line)
  where strpos(p.draft_body,old_line)>0
   and olympiad_private.approved_followup_copy(p.contact_name,replace(p.draft_body,old_line,new_line))
   and not exists(select 1 from public.organizer_prospect_messages m where m.prospect_id=p.id and m.step='followup');

 -- Drafts already copied to Gmail hold the old text there too. Queue a fresh draft under a new message id;
 -- the normal draft check approves it only if it matches the wording above. Drafts held for any other
 -- error, and anything with a send in progress, are left alone.
 update olympiad_private.outreach_gmail_drafts z set
   body=replace(z.body,old_line,new_line),export_state='pending',export_attempts=0,
   rfc_message_id='<'||gen_random_uuid()::text||'@saguaros.com>',gmail_thread_id=null,
   content_hash=null,approved_hash=null,approved_at=null,lease_until=null,synced_at=null,last_error=''
  from public.organizer_prospects p
  where p.id=z.prospect_id and z.step='followup' and strpos(z.body,old_line)>0
   and (z.export_state in ('pending','ready') or (z.export_state='error' and z.last_error='Draft missing or duplicated. Nothing will send.'))
   and olympiad_private.approved_followup_copy(p.contact_name,replace(z.body,old_line,new_line))
   and not exists(select 1 from public.organizer_prospect_messages m where m.prospect_id=p.id and m.step='followup')
   and not exists(select 1 from olympiad_private.outreach_send_attempts a where a.prospect_id=p.id and a.step='followup' and a.state<>'cancelled');
end $migrate$;
commit;

-- Check: how many unsent follow-ups still carry the old wording, by state. They cannot send.
select z.export_state,count(*) from olympiad_private.outreach_gmail_drafts z
 where z.step='followup' and z.export_state<>'sent' and strpos(z.body,'until next year')>0 group by 1;

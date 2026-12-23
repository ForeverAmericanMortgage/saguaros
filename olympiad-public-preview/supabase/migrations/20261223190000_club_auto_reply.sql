-- Automatic answers to club members who reply to Sean's personal check-in (requested by Sean 2026-12-23).
-- Ships switched off. mode: off | draft (everything saved unsent) | auto (a clear yes or "I'll get back to you" sends).
-- Member emails and one-pagers are loaded separately and never live in the repository.
create table olympiad_private.club_reply_settings(
 id boolean primary key default true check(id),
 mode text not null default 'off' check(mode in ('off','draft','auto')),
 since timestamptz not null default now(),
 last_checked_at timestamptz,
 last_error text not null default '' check(length(last_error)<=200)
);
insert into olympiad_private.club_reply_settings(id) values(true);
create table olympiad_private.club_reply_members(
 email text primary key check(email=lower(email) and email ~ '^[a-z0-9.]+@saguaros\.com$'),
 name text not null check(length(name) between 2 and 80),
 guide_pdf bytea not null,guide_png bytea not null
);
-- One row per member, written before anything is sent, so nobody is ever answered twice.
create table olympiad_private.club_replies(
 id uuid primary key default gen_random_uuid(),
 email text not null unique,
 thread_id text,message_id text,
 kind text not null default '',
 state text not null check(state in ('sending','drafting','sent','drafted','uncertain','answered_by_sean')),
 created_at timestamptz not null default now(),completed_at timestamptz
);
alter table olympiad_private.club_reply_settings enable row level security;
alter table olympiad_private.club_reply_members enable row level security;
alter table olympiad_private.club_replies enable row level security;
revoke all on olympiad_private.club_reply_settings,olympiad_private.club_reply_members,olympiad_private.club_replies from public,anon,authenticated;

create function olympiad_outreach_worker.club(p_key text,p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m olympiad_private.outreach_cloud_mailbox;s olympiad_private.club_reply_settings;g olympiad_private.club_reply_members;added uuid;
begin
 select * into m from olympiad_private.outreach_cloud_mailbox where id;
 if p_key is null or length(p_key)<32 or m.worker_key_hash is null or encode(extensions.digest(p_key,'sha256'),'hex') is distinct from m.worker_key_hash then raise insufficient_privilege;end if;
 select * into s from olympiad_private.club_reply_settings where id;
 if p_action='start' then
  if s.mode='off' or m.paused or m.safety_paused_at is not null or m.credential is null then return jsonb_build_object('skip',true);end if;
  return jsonb_build_object('mode',s.mode,'credential',m.credential,'since',s.since,'members',coalesce((select jsonb_agg(c.email) from olympiad_private.club_reply_members c where not exists(select 1 from olympiad_private.club_replies r where r.email=c.email)),'[]'::jsonb));
 elsif p_action='guide' then
  select * into g from olympiad_private.club_reply_members where email=p_data->>'email';
  if g.email is null then return jsonb_build_object('missing',true);end if;
  return jsonb_build_object('name',g.name,'pdf',translate(encode(g.guide_pdf,'base64'),E'\n',''),'png',translate(encode(g.guide_png,'base64'),E'\n',''));
 elsif p_action='claim' then
  -- Re-read the switch so turning it off stops a run that is already under way.
  if s.mode='off' or m.paused or m.safety_paused_at is not null or (p_data->>'action'='send' and (s.mode<>'auto' or p_data->>'kind' not in ('yes','later'))) then return jsonb_build_object('skip',true);end if;
  insert into olympiad_private.club_replies(email,thread_id,message_id,kind,state)
   select c.email,p_data->>'thread_id',p_data->>'message_id',p_data->>'kind',case when p_data->>'action'='send' then 'sending' else 'drafting' end from olympiad_private.club_reply_members c where c.email=p_data->>'email'
   on conflict do nothing returning id into added;
  if added is null then return jsonb_build_object('skip',true);end if;
  return jsonb_build_object('id',added);
 elsif p_action='complete' then
  update olympiad_private.club_replies set state=p_data->>'state',completed_at=now() where id=(p_data->>'id')::uuid and state in ('sending','drafting') and p_data->>'state' in ('sent','drafted','uncertain');
  return '{}'::jsonb;
 elsif p_action='answered' then
  insert into olympiad_private.club_replies(email,state,completed_at) select c.email,'answered_by_sean',now() from olympiad_private.club_reply_members c where c.email=p_data->>'email' on conflict do nothing;
  return '{}'::jsonb;
 elsif p_action='checked' then
  update olympiad_private.club_reply_settings set last_checked_at=now(),last_error=left(coalesce(p_data->>'error',''),200) where id;
  return '{}'::jsonb;
 else raise check_violation;end if;
end $$;
revoke all on function olympiad_outreach_worker.club(text,text,jsonb) from public,anon,authenticated;
grant execute on function olympiad_outreach_worker.club(text,text,jsonb) to anon;
create function public.organizer_club_worker(p_key text,p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select olympiad_outreach_worker.club(p_key,p_action,p_data)$$;
revoke all on function public.organizer_club_worker(text,text,jsonb) from public,authenticated;
grant execute on function public.organizer_club_worker(text,text,jsonb) to anon;

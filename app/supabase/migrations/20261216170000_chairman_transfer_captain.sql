create table olympiad_private.captain_transfers (
 id bigint generated always as identity primary key,
 team_id uuid not null, previous_owner uuid not null, new_owner uuid not null,
 chairman_id uuid not null, transferred_at timestamptz not null default now()
);
alter table olympiad_private.captain_transfers enable row level security;
revoke all on olympiad_private.captain_transfers from public, anon, authenticated;

create function public.chairman_transfer_captain(
 p_team uuid, p_current text, p_email text, p_name text, p_phone text, p_confirmation text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 t public.teams%rowtype;
 recipient uuid;
 previous_email text;
 fingerprint text;
begin
 if auth.uid() is null or not olympiad_private.chairman_access_allowed() then
   raise exception 'Chairman required' using errcode='42501';
 end if;
 if nullif(trim(p_email),'') is null or p_name is null or length(p_name)>120
    or p_name !~ '\S+\s+\S+' or p_phone is null or length(p_phone)>40
    or length(regexp_replace(p_phone,'[^0-9]','','g')) not between 10 and 15 then
   return jsonb_build_object('error','Check the email, full name and phone.');
 end if;
 select a.* into t from public.teams a join public.event_editions e on e.id=a.event_id
 where a.id=p_team and e.year=2027 and a.status='registered' for update of a;
 if not found or exists(select from public.team_reviews where team_id=p_team and status='declined') then
   return jsonb_build_object('error','Only active registrations can be transferred.');
 end if;
 select email into previous_email from auth.users where id=t.captain_user_id for share;
 if previous_email is null or lower(previous_email) is distinct from lower(trim(p_current)) then
   return jsonb_build_object('error','Captain changed. Refresh the team overview.');
 end if;
 select u.id into recipient from auth.users u join public.pilot_captains c on c.user_id=u.id
 where lower(u.email)=lower(trim(p_email)) and u.email_confirmed_at is not null
 and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
 and not u.is_anonymous and not u.is_sso_user for update of u;
 if recipient is null then
   return jsonb_build_object('error','No eligible verified account. Ask the captain to sign in once with that email at scottsdaleolympiad.com/#signin without registering another team.');
 elsif recipient=t.captain_user_id then
   return jsonb_build_object('error','That account already manages this team.');
 elsif exists(select from public.teams where captain_user_id=recipient and event_id=t.event_id) then
   return jsonb_build_object('error','That account already manages a team this season. Check for duplicate registrations.');
 end if;
 perform 1 from public.businesses where id=t.business_id and owner_user_id=t.captain_user_id for update;
 if not found or exists(select from public.teams where business_id=t.business_id and id<>t.id) then
   return jsonb_build_object('error','Shared or mismatched business ownership needs manual review.');
 end if;
 perform 1 from public.team_captain_details where team_id=t.id for update;
 if not found then return jsonb_build_object('error','Captain details are missing.'); end if;
 select md5(jsonb_build_array(t.id,t.updated_at,t.captain_user_id,recipient,p_email,p_name,p_phone,d.name,d.phone,auth.uid())::text)
 into fingerprint from public.team_captain_details d where d.team_id=t.id;
 if p_confirmation is null then
   return jsonb_build_object('confirmation',fingerprint,'company',t.company_name);
 elsif p_confirmation<>fingerprint then
   return jsonb_build_object('error','Team details changed. Refresh and review again.');
 end if;
 update public.businesses set owner_user_id=recipient where id=t.business_id;
 update public.teams set captain_user_id=recipient where id=t.id;
 update public.team_captain_details set name=trim(p_name),phone=trim(p_phone) where team_id=t.id;
 insert into olympiad_private.captain_transfers(team_id,previous_owner,new_owner,chairman_id)
 values(t.id,t.captain_user_id,recipient,auth.uid());
 return jsonb_build_object('transferred',true);
end $$;
revoke all on function public.chairman_transfer_captain(uuid,text,text,text,text,text) from public,anon;
grant execute on function public.chairman_transfer_captain(uuid,text,text,text,text,text) to authenticated;

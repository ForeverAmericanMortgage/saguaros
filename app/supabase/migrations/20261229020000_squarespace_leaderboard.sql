-- Squarespace orders on the fundraising leaderboard. Apply to the isolated Olympiad project only.
-- Ships off: nothing is accepted until a key hash is stored and enabled is set to true (docs/squarespace-leaderboard.md).
-- The internal hub sends order number, team, member and amounts. Buyer details are refused here, not only left out there.

create table olympiad_private.squarespace_sync (
 id boolean primary key default true check(id),
 enabled boolean not null default false,
 key_hash text check(key_hash ~ '^[0-9a-f]{64}$'),
 last_received_at timestamptz
);
insert into olympiad_private.squarespace_sync default values;
alter table olympiad_private.squarespace_sync enable row level security;
revoke all on olympiad_private.squarespace_sync from public,anon,authenticated;

alter table public.fundraising_ledger
 add column source_order_number text not null default '' check(length(source_order_number)<=60),
 add column source_modified_at timestamptz,
 add column hold_reason text not null default '' check(hold_reason in ('','no_team','no_match','ambiguous','mixed','invoice','unpaid','possible_duplicate','refunded','chairman')),
 add column chairman_decision text not null default '' check(chairman_decision in ('','count','hold','leave_off'));

-- An exact team match from Squarespace may post without a person. Every other source still needs the chairman.
alter table public.fundraising_ledger drop constraint fundraising_ledger_check;
alter table public.fundraising_ledger add constraint fundraising_ledger_posted_check check(
 status<>'posted' or (team_id is not null and attribution_status='matched' and verified_at is not null and (verified_by is not null or source_namespace='squarespace')));

-- Names the chairman has matched by hand, so the next order with the same wording goes to the same team.
create table public.squarespace_team_names (
 event_id uuid not null references public.event_editions(id),
 name_key text not null check(length(name_key) between 1 and 500),
 team_id uuid not null references public.teams(id) on delete cascade,
 primary key(event_id,name_key)
);
alter table public.squarespace_team_names enable row level security;
revoke all on public.squarespace_team_names from public,anon,authenticated;
grant select,insert,update on public.squarespace_team_names to authenticated;
create policy chairman_team_names on public.squarespace_team_names for all to authenticated
 using((select olympiad_private.chairman_access_allowed())) with check((select olympiad_private.chairman_access_allowed()));

create function olympiad_private.team_name_key(p_name text) returns text
language sql immutable set search_path='' as $$
 select regexp_replace(regexp_replace(replace(lower(coalesce(p_name,'')),'&',' and '),'\m(llc|incorporated|inc|corporation|corp|ltd)\M','','g'),'[^a-z0-9]','','g');
$$;
revoke all on function olympiad_private.team_name_key(text) from public,anon;
grant execute on function olympiad_private.team_name_key(text) to authenticated;

create or replace function olympiad_private.check_ledger_entry() returns trigger
language plpgsql security invoker set search_path='' as $$
declare v_import boolean;
begin
 -- Only the receiving function below runs as the table owner. Signed-in people always take the chairman path.
 v_import:=new.source_namespace='squarespace' and auth.uid() is null
  and current_user=(select pg_catalog.pg_get_userbyid(c.relowner) from pg_catalog.pg_class c where c.oid=tg_relid);
 if not v_import and (auth.uid() is null or not exists(select 1 from public.organizer_memberships where user_id=auth.uid())) then raise exception 'Organizer access required'; end if;
 if new.team_id is not null and not exists(select 1 from public.teams t where t.id=new.team_id and t.event_id=new.event_id) then raise exception 'Team and event must match'; end if;
 if v_import then
  if new.status='posted' then new.verified_at:=coalesce(new.verified_at,now()); else new.verified_by:=null; new.verified_at:=null; end if;
 elsif new.status='posted' then
  new.verified_by:=auth.uid(); new.verified_at:=now();
 end if;
 return new;
end $$;

create or replace function olympiad_private.sync_fundraising_totals() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_team uuid;
begin
 -- check_ledger_entry has already refused any squarespace row not written by the receiving function or the chairman.
 if not (new.source_namespace='squarespace' and auth.uid() is null) and (auth.uid() is null or not olympiad_private.chairman_access_allowed()) then raise exception 'Organizer access required'; end if;
 -- Serialize all ledger projection writers before reading totals; order is fixed.
 -- A single event-scale ledger lock prevents lost aggregates when separate rows change concurrently.
 perform pg_advisory_xact_lock(hashtextextended('olympiad:fundraising-ledger',0));
 for v_team in select distinct x from unnest(array[new.team_id,case when tg_op='UPDATE' then old.team_id else null end]) x where x is not null order by x loop
  insert into public.team_fundraising_totals(team_id,event_id,total_cents,posted_entries,updated_at)
  -- fundraising_ledger_posted_check guarantees every posted row is matched and verified.
  select t.id,t.event_id,coalesce(sum(l.amount_cents) filter(where l.status='posted'),0),count(l.id) filter(where l.status='posted'),now()
  from public.teams t left join public.fundraising_ledger l on l.team_id=t.id and l.event_id=t.event_id where t.id=v_team group by t.id,t.event_id
  on conflict(team_id) do update set total_cents=excluded.total_cents,posted_entries=excluded.posted_entries,updated_at=excluded.updated_at;
 end loop;
 return new;
end $$;

-- Each order is sent as its current state, so receiving it again changes nothing.
create function public.receive_squarespace_orders(p_key text,p_orders jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 s olympiad_private.squarespace_sync; v_event uuid; o jsonb; pay public.fundraising_ledger; v_found boolean;
 v_id text; v_raw text; v_key text; v_payment text; v_paid bigint; v_refunded bigint; v_modified timestamptz;
 v_team uuid; v_status text; v_reason text; v_match text; n bigint;
 v_counted integer:=0; v_held integer:=0; v_off integer:=0; v_stale integer:=0;
begin
 select * into s from olympiad_private.squarespace_sync;
 if p_key is null or length(p_key)<32 or s.key_hash is null or encode(sha256(convert_to(p_key,'UTF8')),'hex')<>s.key_hash then raise insufficient_privilege; end if;
 if not s.enabled then return jsonb_build_object('enabled',false); end if;
 if p_orders is null or jsonb_typeof(p_orders)<>'array' or jsonb_array_length(p_orders)>200 then raise exception 'Send up to 200 orders' using errcode='22023'; end if;
 select id into strict v_event from public.event_editions where year=2027;
 perform pg_advisory_xact_lock(hashtextextended('olympiad:fundraising-ledger',0));

 for o in select value from jsonb_array_elements(p_orders) loop
  if exists(select 1 from jsonb_object_keys(o) k where k not in ('order_id','order_number','team','member','paid_cents','refunded_cents','payment','mixed','modified_at')) then
   raise exception 'Unexpected order field' using errcode='22023';
  end if;
  v_id:=btrim(o->>'order_id'); v_raw:=btrim(coalesce(o->>'team','')); v_payment:=o->>'payment'; v_modified:=(o->>'modified_at')::timestamptz;
  v_paid:=(o->>'paid_cents')::bigint; v_refunded:=least(greatest((o->>'refunded_cents')::bigint,0),v_paid);
  if v_id is null or v_modified is null or v_paid is null or v_refunded is null or v_payment is null or v_payment not in ('paid','unpaid','invoice') then
   raise exception 'Incomplete order' using errcode='22023';
  end if;

  select * into pay from public.fundraising_ledger where source_namespace='squarespace' and source_transaction_id=v_id and source_entry_key='payment';
  v_found:=found;
  if v_found and pay.source_modified_at>v_modified then v_stale:=v_stale+1; continue; end if;
  if not v_found and v_refunded>=v_paid then continue; end if;

  -- Suggest a team, unless the chairman chose one or the order is already counted.
  v_team:=null; v_match:='';
  if v_found and (pay.chairman_decision<>'' or pay.status='posted') then v_team:=pay.team_id;
  elsif coalesce((o->>'mixed')::boolean,false) then v_match:='mixed';
  else
   v_key:=olympiad_private.team_name_key(v_raw);
   if v_key='' then v_match:='no_team';
   else
    select a.team_id into v_team from public.squarespace_team_names a where a.event_id=v_event and a.name_key=v_key;
    if v_team is null then
     select count(*),(array_agg(t.id))[1] into n,v_team from public.teams t left join public.team_reviews r on r.team_id=t.id
      where t.event_id=v_event and t.status='registered' and coalesce(r.status,'pending')<>'declined' and olympiad_private.team_name_key(t.team_name)=v_key;
     if n=0 then
      select count(*),(array_agg(t.id))[1] into n,v_team from public.teams t left join public.team_reviews r on r.team_id=t.id
       where t.event_id=v_event and t.status='registered' and coalesce(r.status,'pending')<>'declined' and olympiad_private.team_name_key(t.company_name)=v_key;
     end if;
     if n<>1 then v_team:=null; v_match:=case when n=0 then 'no_match' else 'ambiguous' end; end if;
    end if;
   end if;
  end if;

  v_status:='pending'; v_reason:='';
  if v_found and pay.chairman_decision='leave_off' then v_status:='void';
  elsif v_refunded>=v_paid then v_status:='void'; v_reason:='refunded';
  elsif v_found and pay.chairman_decision='hold' then v_reason:='chairman';
  elsif v_found and pay.chairman_decision='count' then v_status:='posted';
  elsif v_payment<>'paid' then v_reason:=v_payment;
  elsif v_match<>'' then v_reason:=v_match;
  elsif v_found and pay.status='posted' then v_status:='posted';
  elsif o->>'order_number' ~ '^[0-9]+$' and exists(select 1 from public.fundraising_ledger h where h.event_id=v_event and h.source_namespace='chairman' and h.status='posted'
   and h.amount_cents in (v_paid,v_paid-v_refunded) and h.olympiad_team_raw ~ ('\m'||(o->>'order_number')||'\M')) then v_reason:='possible_duplicate';
  else v_status:='posted';
  end if;

  insert into public.fundraising_ledger as l(event_id,team_id,source_namespace,source_transaction_id,source_entry_key,source_order_number,source_modified_at,referring_club_member_raw,olympiad_team_raw,attribution_status,amount_cents,status,hold_reason)
  select v_event,v_team,'squarespace',v_id,e.entry_key,coalesce(o->>'order_number',''),v_modified,btrim(coalesce(o->>'member','')),v_raw,
   case when v_team is not null then 'matched' when v_match='ambiguous' then 'ambiguous' else 'unmatched' end,e.cents,v_status,v_reason
  from (values('payment',case when v_paid>0 then v_paid else pay.amount_cents end),('refund',-v_refunded)) e(entry_key,cents) where e.cents<>0
  on conflict(source_namespace,source_transaction_id,source_entry_key) do update set
   team_id=excluded.team_id,source_order_number=excluded.source_order_number,source_modified_at=excluded.source_modified_at,referring_club_member_raw=excluded.referring_club_member_raw,
   olympiad_team_raw=excluded.olympiad_team_raw,attribution_status=excluded.attribution_status,amount_cents=excluded.amount_cents,status=excluded.status,hold_reason=excluded.hold_reason
   where (l.team_id,l.source_order_number,l.source_modified_at,l.referring_club_member_raw,l.olympiad_team_raw,l.attribution_status,l.amount_cents,l.status,l.hold_reason)
    is distinct from (excluded.team_id,excluded.source_order_number,excluded.source_modified_at,excluded.referring_club_member_raw,excluded.olympiad_team_raw,excluded.attribution_status,excluded.amount_cents,excluded.status,excluded.hold_reason);
  if v_refunded=0 then
   -- A refund that did not go through. Void first so the team total is recalculated.
   update public.fundraising_ledger set status='void' where source_namespace='squarespace' and source_transaction_id=v_id and source_entry_key='refund';
   delete from public.fundraising_ledger where source_namespace='squarespace' and source_transaction_id=v_id and source_entry_key='refund';
  end if;
  if v_status='posted' then v_counted:=v_counted+1; elsif v_status='pending' then v_held:=v_held+1; else v_off:=v_off+1; end if;
 end loop;

 update olympiad_private.squarespace_sync set last_received_at=now();
 return jsonb_build_object('enabled',true,'counted',v_counted,'held',v_held,'off',v_off,'stale',v_stale);
end $$;
revoke all on function public.receive_squarespace_orders(text,jsonb) from public,authenticated;
grant execute on function public.receive_squarespace_orders(text,jsonb) to anon;

create function public.chairman_squarespace_orders() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not olympiad_private.chairman_access_allowed() then raise exception 'Organizer access required' using errcode='42501'; end if;
 return (select jsonb_build_object('enabled',s.enabled,'last_received_at',s.last_received_at,'orders',coalesce((
  select jsonb_agg(to_jsonb(x)-'place' order by x.created_at desc) from (
   select p.source_transaction_id as order_id,p.source_order_number as order_number,p.team_id,p.olympiad_team_raw as team,p.referring_club_member_raw as member,
    p.amount_cents as paid_cents,-coalesce(r.amount_cents,0) as refunded_cents,p.status,p.hold_reason,p.created_at,
    row_number() over(partition by p.status order by p.created_at desc) as place
   from public.fundraising_ledger p left join public.fundraising_ledger r on r.source_namespace='squarespace' and r.source_transaction_id=p.source_transaction_id and r.source_entry_key='refund'
   where p.source_namespace='squarespace' and p.source_entry_key='payment' and p.event_id=(select id from public.event_editions where year=2027)
  ) x where x.status='pending' or x.place<=100),'[]'::jsonb)) from olympiad_private.squarespace_sync s);
end $$;
revoke all on function public.chairman_squarespace_orders() from public,anon;
grant execute on function public.chairman_squarespace_orders() to authenticated;

-- The chairman's choice sticks: later imports update amounts and refunds but never undo it.
create function public.review_squarespace_order(p_order_id text,p_decision text,p_team_id uuid default null,p_remember boolean default false) returns void
language plpgsql security invoker set search_path='' as $$
declare pay public.fundraising_ledger; v_key text;
begin
 if auth.uid() is null or not olympiad_private.chairman_access_allowed() then raise exception 'Organizer access required' using errcode='42501'; end if;
 if p_decision is null or p_decision not in ('count','hold','leave_off') then raise exception 'Choose what to do with this order' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('olympiad:fundraising-ledger',0));
 select * into pay from public.fundraising_ledger where source_namespace='squarespace' and source_transaction_id=p_order_id and source_entry_key='payment';
 if not found then raise exception 'Order not found' using errcode='P0002'; end if;
 if pay.hold_reason='refunded' then raise exception 'Order was refunded' using errcode='22023'; end if;
 if p_decision='count' and p_team_id is null then raise exception 'Choose a team' using errcode='22023'; end if;
 update public.fundraising_ledger set chairman_decision=p_decision,
  team_id=case when p_decision='count' then p_team_id else team_id end,
  attribution_status=case when p_decision='count' then 'matched' else attribution_status end,
  status=case p_decision when 'count' then 'posted' when 'hold' then 'pending' else 'void' end,
  hold_reason=case when p_decision='hold' then 'chairman' else '' end
 where source_namespace='squarespace' and source_transaction_id=p_order_id;
 v_key:=olympiad_private.team_name_key(pay.olympiad_team_raw);
 if p_decision='count' and p_remember and v_key<>'' and pay.hold_reason<>'mixed' then
  insert into public.squarespace_team_names(event_id,name_key,team_id) values(pay.event_id,v_key,p_team_id)
  on conflict(event_id,name_key) do update set team_id=excluded.team_id;
 end if;
end $$;
revoke all on function public.review_squarespace_order(text,text,uuid,boolean) from public,anon;
grant execute on function public.review_squarespace_order(text,text,uuid,boolean) to authenticated;

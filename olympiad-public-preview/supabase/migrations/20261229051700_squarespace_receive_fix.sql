-- Apply to the isolated Olympiad project only.
-- Supabase refuses any UPDATE without a WHERE on API connections (error 21000), so every delivery from the hub failed
-- at its last step and was undone. Only that one line changes. Existing permissions are kept.

create or replace function public.receive_squarespace_orders(p_key text,p_orders jsonb) returns jsonb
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

 update olympiad_private.squarespace_sync set last_received_at=now() where id;
 return jsonb_build_object('enabled',true,'counted',v_counted,'held',v_held,'off',v_off,'stale',v_stale);
end $$;

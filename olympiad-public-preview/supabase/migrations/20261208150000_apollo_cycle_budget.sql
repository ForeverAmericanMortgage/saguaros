-- Research credit budget resets with Apollo's billing cycle instead of counting every credit ever spent.
-- Root cause (Dec 8, 2026): begin/reserve summed ALL outreach_apollo_batches, so once ~2,500 credits were
-- spent in October the lifetime total stayed >= credit_budget and research skipped silently every day,
-- before the free balance check could refresh the stored balance (stuck at 0).
-- This patches the LIVE function text in place (the live database differs from the repo) and fails closed:
-- if any expected text is missing it raises and nothing changes. Caps, hours and copy are untouched.
alter table olympiad_private.outreach_apollo_config add column if not exists cycle_start date;

do $patch$
declare src text;old text;cycle text;n integer;
begin
 old=$old$select coalesce(sum(coalesce(actual_credits,reserved_credits)),0) into used from olympiad_private.outreach_apollo_batches;$old$;
 -- Current cycle: the Apollo cycle start when known, otherwise the last 30 days.
 cycle=$new$select coalesce(sum(coalesce(actual_credits,reserved_credits)),0) into used from olympiad_private.outreach_apollo_batches where local_day>=coalesce(c.cycle_start,(now() at time zone 'America/Phoenix')::date-30);$new$;

 src=pg_get_functiondef('olympiad_outreach_worker.apollo(text,text,jsonb)'::regprocedure);
 n=(length(src)-length(replace(src,old,'')))/length(old);
 if n<1 then raise exception 'Apollo research budget source changed; cycle budget patch not applied';end if;
 src=replace(src,old,cycle);
 old=$old$set remaining=(p_data->>'remaining')::numeric,checked_at=now() where id;$old$;
 if position(old in src)=0 then raise exception 'Apollo balance source changed; cycle budget patch not applied';end if;
 src=replace(src,old,$new$set remaining=(p_data->>'remaining')::numeric,checked_at=now(),cycle_start=case when coalesce(p_data->>'cycle_start','')~'^\d{4}-\d{2}-\d{2}' then left(p_data->>'cycle_start',10)::date else cycle_start end where id;$new$);
 execute src;

 src=pg_get_functiondef('olympiad_private.apollo_alert_status(date,numeric,timestamptz)'::regprocedure);
 old=$old$select coalesce(sum(coalesce(actual_credits,reserved_credits)),0) into used from olympiad_private.outreach_apollo_batches;$old$;
 if position(old in src)=0 then raise exception 'Apollo alert source changed; cycle budget patch not applied';end if;
 src=replace(src,old,cycle);
 execute src;
end $patch$;

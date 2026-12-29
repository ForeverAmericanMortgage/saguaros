-- Rollback-only checks for Squarespace orders on the leaderboard. Run as the migration/admin connection after the migration.
-- Every team, person and order here is synthetic. Nothing is sent and nothing is kept.
begin;
create function pg_temp.act(p_sub uuid,p_email text,p_session uuid) returns void language sql as $$
 select set_config('request.jwt.claims',case when p_sub is null then '' else jsonb_build_object('sub',p_sub,'email',p_email,'role','authenticated','is_anonymous',false,'session_id',p_session,'amr',jsonb_build_array(jsonb_build_object('method','oauth')))::text end,true)$$;
create function pg_temp.sent(p_id text,p_team text,p_paid bigint,p_refunded bigint default 0,p_payment text default 'paid',p_minute int default 0,p_mixed boolean default false) returns jsonb language sql as $$
 select jsonb_build_object('order_id',p_id,'order_number',regexp_replace(p_id,'\D','','g'),'team',p_team,'member','Test Member','paid_cents',p_paid,'refunded_cents',p_refunded,'payment',p_payment,'mixed',p_mixed,'modified_at','2027-02-01T00:00:00Z'::timestamptz+make_interval(mins=>p_minute))$$;
create function pg_temp.receive(variadic p_orders jsonb[]) returns jsonb language plpgsql as $$
declare r jsonb; begin
 set local role anon; perform set_config('request.jwt.claims','',true);
 r:=public.receive_squarespace_orders(repeat('k',40),to_jsonb(p_orders)); reset role; return r; end $$;
create function pg_temp.review(p_id text,p_decision text,p_team uuid default null,p_remember boolean default false) returns void language plpgsql as $$
begin
 perform pg_temp.act(current_setting('t.chair')::uuid,'scaldwell@saguaros.com',current_setting('t.session')::uuid);
 set local role authenticated; perform public.review_squarespace_order(p_id,p_decision,p_team,p_remember); reset role; perform pg_temp.act(null,null,null); end $$;
create function pg_temp.expect(p_label text,p_actual anyelement,p_expected anyelement) returns void language plpgsql as $$
begin if p_actual is distinct from p_expected then raise exception '%: got %, expected %',p_label,p_actual,p_expected; end if; end $$;
create function pg_temp.total(p_team uuid) returns bigint language sql as $$ select coalesce((select total_cents from public.team_fundraising_totals where team_id=p_team),0) $$;
create function pg_temp.state(p_id text) returns text language sql as $$ select status||':'||hold_reason from public.fundraising_ledger where source_namespace='squarespace' and source_transaction_id=p_id and source_entry_key='payment' $$;

do $test$
declare chair uuid; sess uuid:=gen_random_uuid(); cap uuid:=gen_random_uuid(); ev uuid; ind uuid; biz uuid; a uuid; b uuid; c uuid; d uuid; r jsonb; before_rows bigint;
begin
 -- Fixtures. Replica mode skips the sign-in triggers for setup only.
 set local session_replication_role=replica;
 select id into chair from auth.users where lower(email)='scaldwell@saguaros.com';
 if chair is null then chair:=gen_random_uuid(); insert into auth.users(id,email,email_confirmed_at) values(chair,'scaldwell@saguaros.com',now()); end if;
 insert into auth.users(id,email,email_confirmed_at) values(cap,'captain@orders.test',now());
 insert into auth.sessions(id,user_id) values(sess,chair);
 insert into auth.mfa_amr_claims(id,session_id,authentication_method,created_at,updated_at) values(gen_random_uuid(),sess,'oauth',now(),now());
 if not exists(select 1 from auth.identities where user_id=chair and provider='google') then insert into auth.identities(user_id,provider,identity_data) values(chair,'google','{"email":"scaldwell@saguaros.com"}'); end if;
 insert into public.organizer_memberships(user_id) values(chair) on conflict do nothing;
 select id into ev from public.event_editions where year=2027; select id into ind from public.industries limit 1;
 insert into public.businesses(owner_user_id,name) values(cap,'ZZ Orders Test') returning id into biz;
 insert into public.teams(event_id,business_id,captain_user_id,team_name,company_name,slug,industry_id) values(ev,biz,cap,'ZZ Smith & Sons, LLC','ZZ Smith Group','zz-a',ind) returning id into a;
 insert into public.teams(event_id,business_id,captain_user_id,team_name,company_name,slug,industry_id) values(ev,biz,cap,'ZZ Twins Red','ZZ Twins','zz-b',ind) returning id into b;
 insert into public.teams(event_id,business_id,captain_user_id,team_name,company_name,slug,industry_id) values(ev,biz,cap,'ZZ Twins Blue','ZZ Twins','zz-c',ind) returning id into c;
 insert into public.teams(event_id,business_id,captain_user_id,team_name,company_name,slug,industry_id) values(ev,biz,cap,'ZZ Declined','ZZ Declined','zz-d',ind) returning id into d;
 insert into public.team_reviews(team_id,status) values(d,'declined') on conflict(team_id) do update set status='declined';
 set local session_replication_role=origin;
 perform set_config('t.chair',chair::text,true),set_config('t.session',sess::text,true);

 -- Off by default, wrong key refused, private tables closed.
 update olympiad_private.squarespace_sync set enabled=false,key_hash=null;
 begin perform pg_temp.receive(pg_temp.sent('t-1','x',100)); raise exception 'accepted before a key was set'; exception when insufficient_privilege then null; end;
 update olympiad_private.squarespace_sync set key_hash=encode(sha256(convert_to(repeat('k',40),'UTF8')),'hex');
 perform pg_temp.expect('switched off',pg_temp.receive(pg_temp.sent('t-1','ZZ Smith & Sons',100)),'{"enabled":false}'::jsonb);
 perform pg_temp.expect('nothing saved while off',pg_temp.state('t-1'),null::text);
 update olympiad_private.squarespace_sync set enabled=true;
 begin set local role anon; perform public.receive_squarespace_orders(repeat('x',40),'[]'); raise exception 'wrong key accepted'; exception when insufficient_privilege then null; end;
 begin set local role anon; perform public.chairman_squarespace_orders(); raise exception 'anon read orders'; exception when insufficient_privilege then null; end;
 perform pg_temp.act(cap,'captain@orders.test',gen_random_uuid());
 begin set local role authenticated; perform public.chairman_squarespace_orders(); raise exception 'captain read orders'; exception when insufficient_privilege then null; end;
 begin set local role authenticated; perform public.review_squarespace_order('t-1','count',a); raise exception 'captain reviewed an order'; exception when insufficient_privilege then null; end;
 begin set local role authenticated; insert into public.fundraising_ledger(event_id,team_id,source_namespace,source_transaction_id,amount_cents,status,attribution_status) values(ev,a,'squarespace','forged',100,'posted','matched'); raise exception 'captain forged an order'; exception when others then if sqlerrm not in ('Organizer access required') and sqlstate<>'42501' then raise; end if; end;
 begin perform pg_temp.receive(pg_temp.sent('t-1','x',100)||'{"customer_email":"buyer@example.test"}'); raise exception 'buyer details accepted'; exception when invalid_parameter_value then null; end;

 -- Matching: wording differences, company name, shared company, unknown, blank, declined, mixed.
 r:=pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000),pg_temp.sent('t-2','ZZ Smith Group',2500),pg_temp.sent('t-3','ZZ Twins',1000),pg_temp.sent('t-4','ZZ Nobody',1000),pg_temp.sent('t-5','',1000),pg_temp.sent('t-6','ZZ Declined',1000),pg_temp.sent('t-7','ZZ Twins Red',1000,p_mixed=>true));
 perform pg_temp.expect('counts',r,'{"enabled":true,"counted":2,"held":5,"off":0,"stale":0}'::jsonb);
 perform pg_temp.expect('matched total',pg_temp.total(a),52500::bigint);
 perform pg_temp.expect('shared company',pg_temp.state('t-3'),'pending:ambiguous');
 perform pg_temp.expect('unknown',pg_temp.state('t-4'),'pending:no_match');
 perform pg_temp.expect('blank',pg_temp.state('t-5'),'pending:no_team');
 perform pg_temp.expect('declined',pg_temp.state('t-6'),'pending:no_match');
 perform pg_temp.expect('mixed',pg_temp.state('t-7'),'pending:mixed');

 -- Duplicates: the same order again, twice in one batch, and an out-of-date copy.
 select count(*) into before_rows from public.fundraising_ledger;
 perform pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000),pg_temp.sent('t-1','zz smith and sons',50000));
 perform pg_temp.expect('no double count',pg_temp.total(a),52500::bigint);
 perform pg_temp.expect('no extra rows',(select count(*) from public.fundraising_ledger),before_rows);

 -- Refunds: partial, larger, repeated, stale copy, full, and a refund that fell through.
 perform pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000,10000,p_minute=>1));
 perform pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000,10000,p_minute=>1));
 perform pg_temp.expect('partial refund',pg_temp.total(a),42500::bigint);
 perform pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000,15000,p_minute=>2));
 perform pg_temp.expect('larger refund',pg_temp.total(a),37500::bigint);
 perform pg_temp.expect('stale copy ignored',(pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000))->>'stale')::int,1);
 perform pg_temp.expect('stale total',pg_temp.total(a),37500::bigint);
 perform pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000,50000,p_minute=>3));
 perform pg_temp.expect('full refund',pg_temp.total(a),2500::bigint);
 begin perform pg_temp.review('t-1','count',a); raise exception 'refunded order counted'; exception when invalid_parameter_value then null; end;
 perform pg_temp.receive(pg_temp.sent('t-1','zz smith and sons',50000,0,p_minute=>4));
 perform pg_temp.expect('failed refund restores',pg_temp.total(a),52500::bigint);
 perform pg_temp.receive(pg_temp.sent('t-8','ZZ Smith & Sons',900,900));
 perform pg_temp.expect('already refunded is never added',pg_temp.state('t-8'),null::text);

 -- Unpaid and invoiced orders wait. An unpaid order counts once paid; an invoice counts once the chairman says so.
 perform pg_temp.receive(pg_temp.sent('t-9','ZZ Twins Red',7000,0,'unpaid'),pg_temp.sent('t-10','ZZ Twins Red',100000,0,'invoice'));
 perform pg_temp.expect('unpaid waits',pg_temp.state('t-9'),'pending:unpaid');
 perform pg_temp.expect('invoice waits',pg_temp.state('t-10'),'pending:invoice');
 perform pg_temp.expect('nothing counted',pg_temp.total(b),0::bigint);
 perform pg_temp.receive(pg_temp.sent('t-9','ZZ Twins Red',7000,p_minute=>1));
 perform pg_temp.expect('paid now counts',pg_temp.total(b),7000::bigint);
 perform pg_temp.review('t-10','count',b);
 perform pg_temp.receive(pg_temp.sent('t-10','ZZ Twins Red',100000,0,'invoice',1));
 perform pg_temp.expect('invoice stays counted',pg_temp.total(b),107000::bigint);

 -- Chairman choices stick, move whole orders, and are remembered only when asked.
 perform pg_temp.review('t-4','count',b,true);
 perform pg_temp.expect('assigned',pg_temp.total(b),108000::bigint);
 perform pg_temp.receive(pg_temp.sent('t-4','ZZ Nobody',1000,400,p_minute=>1),pg_temp.sent('t-11','zz nobody inc',500));
 perform pg_temp.expect('refund follows team, name remembered',pg_temp.total(b),108100::bigint);
 perform pg_temp.review('t-4','count',c);
 perform pg_temp.expect('moved off old team',pg_temp.total(b),107500::bigint);
 perform pg_temp.expect('moved to new team',pg_temp.total(c),600::bigint);
 perform pg_temp.review('t-5','leave_off'); perform pg_temp.review('t-2','hold');
 perform pg_temp.receive(pg_temp.sent('t-5','ZZ Smith & Sons',1000,p_minute=>5),pg_temp.sent('t-2','ZZ Smith & Sons',2500,p_minute=>5));
 perform pg_temp.expect('left off stays off',pg_temp.state('t-5'),'void:');
 perform pg_temp.expect('held stays held',pg_temp.state('t-2'),'pending:chairman');
 perform pg_temp.expect('team total after hold',pg_temp.total(a),50000::bigint);

 -- An order the chairman already typed in by hand waits instead of counting twice.
 perform pg_temp.act(chair,'scaldwell@saguaros.com',sess); set local role authenticated;
 insert into public.fundraising_ledger(event_id,team_id,source_namespace,source_transaction_id,olympiad_team_raw,amount_cents,status,attribution_status) values(ev,c,'chairman','zz-hand','Order 9912',30000,'posted','matched');
 reset role;
 perform pg_temp.receive(pg_temp.sent('t-9912','ZZ Twins Blue',30000));
 perform pg_temp.expect('hand entry',pg_temp.state('t-9912'),'pending:possible_duplicate');
 perform pg_temp.expect('counted once',pg_temp.total(c),30600::bigint);

 -- Other sources still need a person, and the chairman can read the list.
 begin insert into public.fundraising_ledger(event_id,team_id,source_namespace,source_transaction_id,amount_cents,status,attribution_status) values(ev,a,'other','x',100,'posted','matched'); raise exception 'unverified source posted'; exception when others then if sqlerrm<>'Organizer access required' then raise; end if; end;
 perform pg_temp.act(chair,'scaldwell@saguaros.com',sess); set local role authenticated; r:=public.chairman_squarespace_orders(); reset role;
 if (select (x->>'refunded_cents')::bigint from jsonb_array_elements(r->'orders') x where x->>'order_id'='t-4') is distinct from 400 or r->>'last_received_at' is null then raise exception 'chairman list is wrong'; end if;
end $test$;
rollback;
select 'PASS: Squarespace matching, duplicates, refunds, unpaid, invoices, chairman choices and access; all changes rolled back' as result;

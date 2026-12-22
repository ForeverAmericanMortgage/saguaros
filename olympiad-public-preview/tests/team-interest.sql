-- Rollback-only checks for the interest form. Safe to run after the migration.
begin;
set local role anon;
select public.submit_team_interest('Pat Lee','Acme Test','Pat@Acme.test','','maybe','sam-jones');
select public.submit_team_interest('Someone Else','Other','pat@acme.test','','maybe','');
do $$ begin
 begin perform 1 from public.team_interest; raise exception 'anon could read interest leads'; exception when insufficient_privilege then null; end;
 begin insert into public.team_interest(name,company,email,intent) values('x','x','x@x.test','in'); raise exception 'anon could insert directly'; exception when insufficient_privilege then null; end;
 begin perform public.submit_team_interest('x','x','bad','','in',''); raise exception 'bad email accepted'; exception when check_violation then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from public.team_interest where email='pat@acme.test')<>1 then raise exception 'repeat submission was not ignored'; end if;
 if (select name from public.team_interest where email='pat@acme.test')<>'Pat Lee' then raise exception 'repeat submission overwrote a lead'; end if;
end $$;
set local role authenticated;
do $$ begin if exists(select 1 from public.team_interest) then raise exception 'non-chairman could read interest leads'; end if; end $$;
reset role;
insert into public.team_interest(name,company,email,intent) select 'n','c','n'||g||'@flood.test','in' from generate_series(1,100) g;
do $$ begin
 begin perform public.submit_team_interest('x','x','late@x.test','','in',''); raise exception 'hourly limit missing'; exception when program_limit_exceeded then null; end;
end $$;
rollback;
select 'team interest checks passed' as result;

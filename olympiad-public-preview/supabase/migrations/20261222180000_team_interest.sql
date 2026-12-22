-- "I'm interested" form on the public site. Apply to the isolated Olympiad project only.
-- Visitors can submit through one function and can never read the table; the chairman can read it.
create table public.team_interest (
 id uuid primary key default gen_random_uuid(),
 event_year integer not null default 2027 check(event_year between 2027 and 2100),
 name text not null check(length(btrim(name)) between 1 and 120),
 company text not null check(length(btrim(company)) between 1 and 160),
 email text not null check(length(email)<=254 and email=lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 phone text not null default '' check(length(phone)<=40),
 intent text not null check(intent in ('in','maybe','call')),
 referring_member text not null default '' check(referring_member ~ '^[a-z0-9-]{0,80}$'),
 created_at timestamptz not null default now(),
 unique(event_year,email,intent)
);
alter table public.team_interest enable row level security;
revoke all on public.team_interest from public,anon,authenticated;
grant select on public.team_interest to authenticated;
create policy chairman_read_interest on public.team_interest for select to authenticated using((select olympiad_private.chairman_access_allowed()));

create function public.submit_team_interest(p_name text,p_company text,p_email text,p_phone text,p_intent text,p_member text) returns void
language plpgsql security definer set search_path='' as $$
begin
 -- A flood of junk stops here instead of filling the list.
 if (select count(*) from public.team_interest where created_at>now()-interval '1 hour')>=100 then
  raise exception 'Too many requests. Please try again later.' using errcode='54000';
 end if;
 -- A repeat submission is ignored, so nobody can overwrite someone else's details.
 insert into public.team_interest(name,company,email,phone,intent,referring_member)
 values(btrim(p_name),btrim(p_company),lower(btrim(p_email)),btrim(coalesce(p_phone,'')),p_intent,coalesce(p_member,''))
 on conflict(event_year,email,intent) do nothing;
end $$;
revoke all on function public.submit_team_interest(text,text,text,text,text,text) from public;
grant execute on function public.submit_team_interest(text,text,text,text,text,text) to anon,authenticated;

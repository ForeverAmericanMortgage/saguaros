# Outreach auto-restore (Dec 8, 2026)

## Root cause
Research has not run since late October because the Apollo research budget counted every credit ever spent, not the credits in the current Apollo billing cycle.
`olympiad_outreach_worker.apollo` `begin` and `reserve` summed all `outreach_apollo_batches`. After about 2,500 credits were spent in October, that lifetime total stayed at or above `credit_budget`. From then on `begin` skipped silently every weekday, before the free balance check ran. The stored balance therefore stayed at 0, and the daily alert kept saying "Confirmed Apollo credits: 0".
Apollo itself shows a new cycle (Nov 19 to Dec 19, 2026) with 2,500 lead credits and 0 used.
With no research there were no new auto-approved drafts. The intro queue ran out on Nov 11, and bumps ran out on Nov 30 because they follow intros by 7 days. Since then the sender logs `No qualified prospects due` every minute.

## Fix
- Migration `20261208150000_apollo_cycle_budget.sql` adds `outreach_apollo_config.cycle_start` and changes the budget sums in `begin`, `reserve` and the research alert to count only the current cycle. The cycle start comes from Apollo's usage report, with the last 30 days as the fallback. The migration patches the live function text in place. If the live text differs it raises an error and changes nothing. Caps, hours, copy and approval rules are unchanged.
- `apollo.ts` passes Apollo's billing-cycle start (a free reporting call) with each balance check and logs `OUTREACH_RESEARCH_SKIP` when research skips.
- The recap now says "Apollo credits used today" instead of the misleading "Confirmed Apollo credits".

## Apply
1. Merge this PR (Vercel deploys main). The app works with or without the migration.
2. Paste `supabase/migrations/20261208150000_apollo_cycle_budget.sql` into the Supabase SQL editor for project `qbqnbwknywkfqnblagsa` and run it.

## Expected cadence after the fix
- Research resumes on the next weekday run between 6:00 AM and 5:00 PM AZ. It runs up to 10 lookups at a time and spends this cycle's Apollo credits up to `credit_budget`.
- New drafts that exactly match the policy copy are auto-approved on their first Gmail sync, as before.
- Intros go out at the live daily cap, 5 minutes apart, 8:00 AM to 6:30 PM AZ on weekdays. Bumps follow automatically 7 days after each intro.
- The 111 old queued candidates are past the 30-day freshness rule and will not send. Research skips their companies.
- `outreach-auto-restore-check.sql` is read-only and confirms the numbers before and after.

# Captain sign-in

Two ways in, both without a password: **Google**, or a **link sent to any email**. Both lead to the same account when the email matches.

Microsoft sign-in ran from October 19 to December 23, 2026 and was retired: 2 people finished it, about 10 attempts did not, and captains with Microsoft inboxes got in with the email link instead. The Supabase Azure provider and `OLYMPIAD_MICROSOFT_SIGN_IN_ENABLED` can be turned off; the site no longer uses them.

The two captains who used Microsoft sign in with an email link to the same address.

# Live fundraising leaderboard

The chairman portal's **Fundraising** tab adds money to a team, removes an entry, and turns the public 2027 board on or off (`event_editions.fundraising_active`). It writes to `fundraising_ledger` with namespace `chairman`; database rules limit that to the chairman and add up the totals. Entries are typed in by hand; the saguaros.com store is not connected.

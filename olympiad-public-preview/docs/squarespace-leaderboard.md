# Squarespace orders on the live leaderboard

Every 10 minutes the internal hub reads Squarespace and sends each Olympiad order to the Olympiad database. A paid order with a clear team goes on the board by itself. Anything unclear waits under **Chairman portal > Fundraising > Squarespace orders**.

The switch is the database's `enabled` setting. To stop the hub from sending as well, set `OLYMPIAD_LEADERBOARD_SYNC_ENABLED` to `false` in the hub. The public leaderboard has its own Go live button and is not touched by this.

## What happens to an order

| Order | Result |
|---|---|
| Paid, team name matches one registered team | Counted |
| No team, unknown team, or a name that fits two teams | Waits for review |
| More than one team, or other items in the same cart | Waits for review |
| Used the `INVOICE` discount code | Waits until the chairman presses "It's paid, count it", because Squarespace shows it as a paid $0 order |
| Payment plan or pending payment | Not counted until Squarespace shows it fully paid |
| Partly refunded | The refunded amount comes off |
| Fully refunded | Comes off the board |
| Sent again | No change. Each order has one record |
| Same number and amount already typed in by hand | Waits for review |

The chairman's choice always wins over later imports. Matching ignores capitals, punctuation, "&" versus "and", and endings like LLC. Only the order number, team, member and amounts leave the hub. The database refuses any other field.

## Set up in Squarespace (Sean)

Checked December 28, 2026: the store page is still titled "2026 Olympiad Sponsorships & Tickets" and all 47 items show 0 in stock.

1. Rename the page for 2027. Best: make new 2027 items and hide the 2026 ones, so the seasons stay apart.
2. Set the 2027 price and quantity for each item.
3. Keep the existing checkout question named exactly **Olympiad Team** and make it required. List each registered team spelled as it is in the chairman portal. It is one list for the whole store. An order with no team there is skipped, because it looks the same as a purchase for another event. To have those wait for review instead, also add an **Olympiad Team** dropdown to the 2027 items.
4. Keep the **Saguaros Club Member** checkout question and update the names.
5. Keep using the discount code **INVOICE** for invoiced sales.
6. When a new team registers, add it to the dropdown.

## Go live (in this order, each with Sean's OK)

1. Finish the Squarespace list above.
2. **Done December 28, 2026.** Merge the pull request. The Olympiad site deploys by itself and nothing visible changes.
3. **Done December 28, 2026, test passed.** Apply `20261229020000_squarespace_leaderboard.sql` to the live Olympiad database (`nwonwhyyvqgqxigrskqc`, never the hub). Then run `tests/squarespace-orders.sql`, which undoes itself.
   **Done December 28, 2026.** Then apply `20261229051700_squarespace_receive_fix.sql`, which lets deliveries from the hub finish.
4. Nothing to make or enter by hand. The hub works out its own key from a secret it already holds, and sends orders through `scottsdaleolympiad.com/olympiad/api/squarespace-orders`. The first day of 2027 sales (December 28, 2026) is set in `olympiad-leaderboard-model.ts`.
5. **Done December 28, 2026.** After the hub is live (step 6), its log says "Its fingerprint is ..." every 10 minutes until the database knows it. The fingerprint is not a secret. Store it:
   `update olympiad_private.squarespace_sync set key_hash='THE FINGERPRINT';`
   Do this again if the hub's Supabase service key is ever changed.
6. **Done December 28, 2026.** Deploy the hub to production. **Merging does not do this.** On December 28, 2026 the hub's live version was from August 31, so this release also carries the hub changes since then: six of the hub's own files, plus its copy of the Olympiad pages.
7. **Done December 28, 2026.** The first clean delivery landed at 6:45 PM Arizona, with no orders to send yet. Turn the database on: `update olympiad_private.squarespace_sync set enabled=true;`
8. **Still to do, after step 1.** Place one small real order for a test team, wait 10 minutes, check the Fundraising tab, then refund it and check that it comes off.
9. **Still to do (Sean).** Press **Go live** in the Fundraising tab when the public board should show.

**To stop it:** `update olympiad_private.squarespace_sync set enabled=false;` takes effect at once. Totals already counted stay.

## Good to know

- While it is on, member alert emails for new orders can arrive within 10 minutes instead of an hour. Each alert still sends once.
- Refunds were invisible to the hub before this, because it only asked Squarespace for paid orders and any refund changes that label. The new job asks for refunds too.
- Each run reads the latest 100 paid and 100 refunded orders (`SQUARESPACE_CRON_MAX_PAGES` x 50) and sends every Olympiad order since the start date.
- Stop typing Squarespace orders in by hand once this is on. Checks and cash still go in by hand.

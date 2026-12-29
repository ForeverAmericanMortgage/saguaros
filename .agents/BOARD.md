# Task board (shared memory for Claude + Codex)

Statuses: `todo` → `doing` → `review` → `done` (or `blocked`).
Each agent updates its own task's status and appends to its log. Claude owns creating, assigning and closing tasks.

---

## T-000 · Pilot the Claude + Codex workflow
- **Owner:** Codex · **Status:** done · **Branch:** `claude/project-thread-3bl08v`
- **Goal:** Prove the hand-off works end to end with a tiny, safe change.
- **Files:** `.agents/BOARD.md` only.
- **Do:** Under this task's log, add one line confirming you read `AGENTS.md` and this board, plus your Codex version (`codex --version`). Commit, push the branch, open a draft PR.
- **Done when:** Draft PR is open and Claude has reviewed it.
- **Log:**
  - Claude: task created.
  - Codex (codex-cli 0.160.1, ChatGPT sign-in): read AGENTS.md and this board. Its sandbox can't write `.agents/` or `.git`, so it could not edit this file or commit.
  - Claude: Sean chose to keep Codex sandboxed and split the work (2026-10-05). Claude recorded Codex's result here, committed, and opened the draft PR. Rules updated in AGENTS.md.

<!-- Template
## T-### · Title
- **Owner:** Claude | Codex · **Status:** todo · **Branch:** `codex/t-###-slug`
- **Goal:** one or two sentences, in plain English.
- **Files:** exact paths this task may touch.
- **Do:** concrete steps.
- **Done when:** checks that prove it.
- **Log:**
  - Claude: task created.
-->


## T-001 · Chairman roster sharing links
- **Owner:** Codex · **Status:** done · **Branch:** `codex/chairman-roster-links`
- **Goal:** Let chairman retrieve each active team's captain roster URL and copy a message for the captain to forward.
- **Files:** `olympiad-public-preview/src/app/olympiad/api/roster-link/route.ts`, `olympiad-public-preview/src/app/olympiad/organizer/{ChairmanRosterLink.tsx,OrganizerDashboard.tsx,organizer.module.css}`, mirrored `app/` paths, `supabase/migrations/20261005203642_chairman_roster_links.sql` in both app trees, `.agents/BOARD.md`.
- **Do:** Retrieve the existing link through strict chairman authorization; create its first link on request; never silently reset expired/disabled links. Copy URL, captain message and email draft. No outbound sends.
- **Done when:** Build/typecheck/lint and UI review complete, draft PR ready for Claude.
- **Log:**
  - Codex: Directly assigned by Sean in this chat; task recorded for Claude review after fetching newly merged shared workflow. Work isolated from Claude's connected checkout.
  - Codex: SQL migration already applied to production before discovering new workflow rules. No chairman UI deployed, no messages sent.
  - Codex: Fresh-main integration passes TypeScript and production build; Olympiad mirrors match. New component/API lint clean; dashboard retains exactly its baseline two errors and one warning. Anonymous RPC execution denied, and authenticated requests without chairman identity rejected in a rolled-back database check.
  - Codex: UI source reviewed for team disclosure placement, read-only URL, copy fallback, email draft and full-width mobile actions. Authenticated browser/UI smoke remains for Claude review: preview environment lacks production auth configuration; no live UI deployment performed.
  - Sean approved this feature on October 5. PR #5 is ready for review; Claude review/merge and authenticated chairman smoke remain before live publication under AGENTS.md.
  - Claude: merged as #5. Marked done; authenticated chairman smoke test still open.

## T-002 · Simplify chairman navigation and team details
- **Owner:** Codex · **Status:** done · **Branch:** `codex/chairman-simpler-teams`
- **Goal:** Clear workspaces, compact team rows, one expanded team, and collapsible details without losing form drafts.
- **Files:** `olympiad-public-preview/src/app/olympiad/organizer/OrganizerDashboard.tsx`, `olympiad-public-preview/src/app/olympiad/organizer/organizer.module.css`, their mirrored `app/` files, `.agents/BOARD.md`.
- **Do:** Overview, Teams, Outreach, People and Planning navigation; concise readiness counts; team/captain, roster, communication and administration sections. Preserve current permissions and actions.
- **Done when:** TypeScript/build, baseline lint comparison and mirror checks pass; review PR includes UI verification notes.
- **Log:**
  - Codex: Sean directly requested this iteration. Starting from fresh main in isolated worktree; no schema changes or outbound messages.
  - Codex: Implemented five isolated workspaces, overview action queues, compact rows with captain/status/roster/next action, one expanded team, four detail sections and optional filters/help. Forms stay mounted so drafts survive navigation.
  - Codex: TypeScript and Next build pass, mirrors match, whitespace check clean. Lint matches existing baseline (2 errors, 1 warning). Playwright with synthetic/local data verified workspace isolation, queue counts, reset/search, single-team expansion, draft preservation and no horizontal overflow at 320/390px. Screenshot evidence: `/tmp/olympiad-chairman-ui-review/output/playwright/{desktop-overview,desktop-teams,mobile-roster}.png`.
  - Codex: Local interactive preview opened at http://127.0.0.1:3048/#overview (sample data, writes blocked). No production UI deployment, permissions/data changes or messages sent. Authenticated live save checks remain for release review; this iteration changes presentation only.
  - Claude: merged as #6 (2026-10-07). Marked done.

## T-003 · Public site UI and readability pass
- **Owner:** Claude · **Status:** review · **Branch:** `claude/busy-ritchie-6xzxsv`
- **Goal:** Clearer calls to action, less clutter above the fold, readable text on phones, and a public site that never looks empty.
- **Files:** `olympiad-public-preview/src/app/olympiad/{OlympiadHub.tsx,PackageCatalog.tsx,olympiad.module.css,pilot/PilotExperience.tsx,pilot/pilot.module.css}` and their `app/` mirrors, `.agents/BOARD.md`.
- **Do:** One CTA name ("Register your team"); fold the feedback bar into the top bar and drop the duplicate returning-captain banner; 2026 total shown as "Nearly $700K" (Sean, 2026-10-07); remove "Refresh teams"; raise minimum text sizes and darken helper grey; full-width mobile package cards, chip fade, "2026 price" wording, drop the overlapping "2026 COLLECTION" badge; day-flow descriptions; directory empty state with 2026 count and leaderboard link; footer with location, contact and social links.
- **Done when:** Typecheck and build pass, mirror in sync, lint unchanged, desktop and mobile screenshots reviewed.
- **Log:**
  - Claude: task created and executed (Sean approved all 11 items, 2026-10-07). Codex not available in the cloud session, so Claude built it.
  - Claude: tsc and next build pass; mirror in sync; app lint 19 → 19 (no new issues). Verified desktop 1440 and mobile 390 screenshots of home, fundraising, guide and teams. Chairman portal untouched.

## T-004 · Captain feedback: reliable saving, larger logos, simpler setup
- **Owner:** Codex · **Status:** review · **Branch:** `codex/olympiad-captain-experience`
- **Goal:** Implement Sean's October 10 assignment from Hamati's pilot feedback and identify related follow-ups.
- **Files:** `olympiad-public-preview/src/app/olympiad/pilot/{PilotExperience.tsx,CaptainProgress.tsx,TeamLogo.tsx,RosterLink.tsx,pilot.module.css,logo-upload.ts}`, `olympiad-public-preview/src/app/olympiad/api/logo/route.ts`, matching `app/src/app/olympiad/` mirrors, new logo-limit migration in both app trees, focused captain/logo tests and implementation notes under `olympiad-public-preview/{tests,docs}/`, `.agents/BOARD.md`.
- **Done when:** Typecheck/build pass, lint has no new issues, mirrors match, autosave failure/conflict and desktop/mobile flows checked; migration and live verification gaps recorded for release review.
- **Log:**
  - Codex: Direct assignment from Sean. Fresh main f1262c0 in isolated worktree; existing dirty primary checkout preserved. No production changes or outbound messages. Desk enrollment is manual; no connected consumer claimed.
  - Codex: Implemented 1.2-second roster autosave with validation, failure/retry status, version-conflict protection and retained navigation guards. Simplified checklist, logo, account and public-sharing disclosures; removed mobile sticky save overlay. Vector originals use signed direct uploads/downloads up to 20 MiB; PNG/JPG remain 4 MiB. Existing originals remain private and retained; vector replacements preserve web images.
  - Codex: TypeScript, production build, five focused API tests, mirror diff and whitespace checks pass. Changed-file ESLint has no new issues versus main (two existing link errors, one existing hook warning). Synthetic Playwright checks passed save/navigation round trip, failure/no retry loop/retry, conflict draft retention/navigation protection, invalid email prevention, 7 MiB AI upload UI, and 320/390px overflow. Screenshots: `output/playwright/captain-{desktop,mobile}.png`. Live read-only SQL confirms private bucket and matching 4 MiB DB constraint; migration is prepared, not applied. No production UI deployed; no commit/push under the Claude-owned release workflow.
  - Release follow-ups: Sean approval and Claude review/packaging; apply only the new logo-limit migration, verify bucket/global limits, then authenticated hosted 7 MiB upload/download/replacement and captain/chairman persistence. Reconcile three existing live October 2 logo migrations missing from the deployable tree before broad migration pushes. Agree a retention/cleanup policy for superseded or abandoned uploads; do not delete old originals blindly because a current public image may reference them. Ask Hamati to retest his actual logo and roster on mobile after release. Existing security-advisor warnings concern intentionally callable invitation/roster RPCs and password protection; audit separately without disabling link access in this change.
  - Codex continuation: Reproduced and fixed an autosave retry edge case: after a failed save, changing a field and immediately reverting it no longer leaves Waiting to save indefinitely. New user edits clear the attempted-snapshot marker; unchanged failed drafts still do not loop. Browser proof: save request count stayed 10 during the retry wait, then became 11 after the reverted edit and displayed All roster changes saved. Release approval remains pending.
  - Sean explicitly approved proceeding on October 10 and waived the Claude/AGENTS approval requirement for this release. Codex owns packaging, merge and verification for this task. Applied only larger_team_logo_originals via Supabase migration API (version 20261010172604); verified private bucket remains private with 20971520-byte limit and PNG/JPG metadata remains capped at 4194304 bytes. Historical migration timestamp drift is unchanged.

## T-005 · One-click teammate signup link
- **Owner:** Codex · **Status:** done · **Branch:** `codex/teammate-copy-link`
- **Files:** both `pilot/RosterLink.tsx` mirrors and `.agents/BOARD.md`.
- **Request:** Sean asked for an easy copy link captains can paste into a team chat for participant self-entry. Existing Claude approval waiver continues for this captain UX work.
- **Change:** Prominent Copy teammate signup link gets the existing authorized link and copies it in one action; a selectable fallback and separate invitation-message copy remain available. No change to link permissions or participant consent.
- Validation: TypeScript/build, changed-file ESLint, mirror and whitespace checks passed. Synthetic browser checks passed first-click link copy, invitation text and blocked-clipboard fallback. PR #10 merged as f242e84; Vercel production deployment dpl_5vGiVz7gT5bgEaRm2trhkhznr494 is Ready and aliased to scottsdaleolympiad.com. Browser behavior was verified with synthetic data; live participant submission was not repeated.

## T-006 · Captain autosave, approval clarity and automatic roster refresh
- **Owner:** Codex · **Status:** ready for release · **Branch:** `codex/captain-autosave-refresh`
- **Files:** both mirrors of `pilot/PilotExperience.tsx`, `pilot/RosterLink.tsx`, and `.agents/BOARD.md`.
- **Request:** Sean explicitly requested autosave, pending-approval clarity, and automatic roster refresh; continuing the authorized captain UX release workflow.
- **Implementation:** Profile/introduction changes save after 1.2 seconds with validation, status and manual retry. Roster polling every 15 seconds and on tab return skips dirty/focused forms and invalidates stale responses. Pending approval explicitly confirms registration submission and invites continued teammate signup.
- **Validation:** TypeScript and production build pass. ESLint matches the existing two link errors and one hook warning. Synthetic browser tests verified profile autosave/reload, failure draft retention, no retry loop, manual retry and automatic teammate refresh on focus.
- Additional browser checks passed dirty-roster protection across focus and polling, save retry, and 15-second periodic refresh. No schema, permission or outreach changes.


## T-007 · New-company prospect outreach tracker
- **Owner:** Codex · **Status:** done (merged #12) · **Branch:** `codex/olympiad-prospect-tracker`
- **Files:** both mirrors of `organizer/{ProspectTracker.tsx,prospect-model.ts,prospects.module.css,OrganizerDashboard.tsx,SeasonOverview.tsx}`, `api/prospects/route.ts`; both `supabase/migrations/20261013164825_organizer_prospect_tracker.sql`; `olympiad-public-preview/tests/{prospect-model.test.cjs,prospect-tracker.sql}`; `.agents/BOARD.md`.
- **Request:** Sean directly requested the exact sent email, 25-company recipient list, better company-specific outreach, and a simple chairman prospect tracker. This is separate from the earlier captain UX approval waiver.
- **Implementation:** Outreach workspace gains company/status/last contact/owner/next follow-up, search and due/interested filters, notes, original-email/Gmail links and source-backed draft fields. Unsaved forms survive filtering/navigation; saves use version checks. Prospects never create a registration or Mailchimp subscription. Strict existing chairman authorization, sticky opt-outs and actual registered-team linking are enforced in the database.
- **Validation:** TypeScript/build passed; new-file lint clean and dashboard matches its existing two errors/one warning. Four model tests passed. Rollback-only live database checks passed chairman insert/update, stale-write suppression, opt-out protection, registration guard, non-Google/other-email/anonymous denial. All 25 private import records satisfied the schema and contained original email, sent timestamp and Gmail thread. Both mirrors match.
- **UI review:** Local browser fixture with 25 actual sent records verified company search, expansion, notes/status save and 390px layout without horizontal overflow. Fixture used browser-memory saves only and was removed before handoff. Screenshots/private import/drafts are under `/Users/seancaldwell/Documents/Agent Desk/Outreach/Olympiad/2026-10-13/`; no prospect PII is included in repository files.
- **Release remaining:** Claude review/commit/PR/merge and Sean approval of schema/import/publication under AGENTS.md; then authenticated chairman save/reload smoke. No permanent production schema/data changes or portal deployment performed. Existing hourly Gmail reply monitor remains active, but automatic tracker reply synchronization has not been implemented. No additional outreach sent.

- T-007 release continuation, October 13: Sean explicitly authorized getting the tracker live, importing all 50 contacted companies, exact sent history, replies and follow-up dates. Scope adds both 20261013171852 message-history migrations. TypeScript/build and four model tests pass; new-file lint clean. Rollback import verifies 51 outbound receipts and 3 inbound summaries. Claude owns review, commit, PR and merge under AGENTS; Codex owns authorized database import, production deployment and live verification. Private queue and recipient data stay outside repo.

- T-007: Sean explicitly waived Claude packaging/review hold and authorized Codex direct release on October 13 after Claude OAuth failed. Both migrations applied with targeted history entries; private import verified 50 contacted companies, 51 outbound messages and 3 response summaries. Self-CC removed. Daily outreach remains 20 new companies plus one seven-day follow-up; portal decisions reconcile into private queue. Live authenticated browser verification pending production build.

## T-008 · Cloud outreach and mailbox reply synchronization
- Owner: Codex. Status: done (merged #13). Branch: codex/olympiad-cloud-outreach.
- Request: Sean authorized cloud outreach and reply tracking while his computer is off. Clay SMTP/IMAP sender connected, warmup off, owner-only. No cloud campaign launched yet.
- Files: both mirrors of organizer/{OutreachCloudSetup.tsx,ProspectTracker.tsx}, api/outreach-cloud/** and cloud-outreach/**; targeted cloud mailbox migration in both app trees; deployed package.json/package-lock.json; tests/cloud-outreach.test.cjs; .agents/BOARD.md.
- Scope: Secure cloud mailbox monitor covering prior Gmail threads, strict chairman setup UI, provider history and suppression. No paid upgrades/topups, no credentials exposed, no automatic interested-reply sends. Existing daily sender remains owner until cloud cutover is verified.

- T-008 scope adds app/package.json and app/package-lock.json so the required source mirror also resolves the new server mailbox libraries. Build, TypeScript, four cloud model/security tests and rollback privilege checks pass. No cloud credential collected or cloud mail sent.

- T-008 verification: TypeScript/build, four cloud tests, changed-file lint and mirror checks pass. Rollback SQL verifies denied worker credentials, private secret denial, chairman-only management, reply dedup and sticky opt-outs. Applied targeted cloud migration; provisioned encrypted worker secret and a five-minute cloud cron, currently paused pending deployment. Cloud mailbox credential remains absent. Existing local sender is not disabled before verified cloud cutover.

## T-009 · Daily cloud prospect sender
- **Owner:** Codex · **Status:** done (merged #14) · **Branch:** `codex/olympiad-cloud-daily`
- **Files:** both mirrors of `cloud-outreach/copy.ts`, `api/outreach-cloud/{send,daily,intake}/route.ts`, `organizer/{DailyCloudOutreach.tsx,ProspectTracker.tsx}`, both `supabase/migrations/20261013191538_outreach_cloud_daily.sql`, focused tests, `.agents/BOARD.md`.
- **Request:** Sean authorized finishing cloud sending after connecting the reply monitor. Existing direct-release approval continues.
- **Log:** Monitor completed live read-only Gmail poll with no errors at 12:12 Arizona time. Local reply automation paused after verified cloud cutover. Building atomic 20-new plus 20-followup daily limits, ten-minute pacing, exact Gmail preflight, sender receipt reconciliation, private candidate intake and contacted-only tracker projection. No new prospects sent today; existing 50 excluded. Clay feed remains draft pending actual qualified input and integration verification.

- T-009 validation: TypeScript/build and seven focused tests pass; new files lint clean, mirrors match. Rollback SQL checked invalid key denial, anonymous privilege denial, independent initial/followup caps, idempotent sender receipts and chairman hold suppression between reservation and sending. Production schema applied with sending disabled; 202 historical exclusions and all 50 exact Gmail/RFC sender receipts imported privately. Clay scheduled research/export remains draft and needs its scoped intake connection and real-run verification.

## T-010 · Atomic cloud research reservations
- Owner: Codex. Status: done (merged #15). Branch: codex/olympiad-research-reservations.
- Files: both mirrors of api/outreach-cloud/intake/route.ts and cloud-outreach/research.ts; both targeted 20261013221015 migrations; deployed tests/research-reservations.*; .agents/BOARD.md.
- Request: Sean authorized weekday cloud outreach. Clay duplicate and 21st-company reservation tests exposed missing atomic research controls. Add scoped company/domain reservation before enrichment, persistent exclusions and 20 reservations per Arizona weekday. Existing sender and reply authorization unchanged; direct review/release waiver applies. No extra prospect sends today.

- T-010 validation: nine focused copy/mail/research tests, TypeScript, production build and changed-file ESLint pass. Rollback-only live SQL denies missing/wrong worker keys and private table access, rejects duplicate snapshot and mismatched reservation, caps twenty-one requests at twenty, and verifies persistent exclusions. Private migration applied; advisors report only existing unrelated warnings. Mirrors match. Preparing authorized direct release; no SMTP sends or paid upgrades.


## T011: Cloud daily progress recap and first-batch review
Status: done (merged #16)
Owner: Codex, Sean approved direct review/release
Files: cloud-outreach/notifications.ts, api/outreach-cloud/run and daily routes, organizer/DailyCloudOutreach.tsx (both mirrors), migration 20261013231055, focused notification tests.
Log: Daily self-only recap, tomorrow morning queued-copy preview, persistent notification deduplication and a chairman release gate for the first smoke batch. Existing cloud polling drives notifications while the computer is off. No prospect sends today.

T011 validation: TypeScript and production build passed; 8 focused tests passed; rollback-only live SQL verified invalid-key denial, snapshot draft identities, notification deduplication, private permissions and sender review hold. Mirror and changed-file ESLint clean. No new advisor findings.


## T012: Atomic company-refill cursor
Status: done (merged #17)
Owner: Codex, direct release authorized by Sean
Files: cloud-outreach/refill.ts and api/outreach-cloud/intake/route.ts in both mirrors; migration20261014040021_outreach_company_refill.sql; focused refill tests.
Log: Put metadata-only refill claims/cursor in the existing private cloud feed. Fifty-company active buffer, below40 threshold, one weekday claim, preserve known companies and uncertain writes. No new Gmail access or prospect sends. Apollo Company Search-only key requires owner confirmation.

T012 validation: TypeScript, production build, 12 focused tests, changed-file ESLint and mirror checks pass. Rollback SQL validates exclusive daily claims, capacity limits, cursor receipts, duplicate completion and private access denial. Private controller remains disabled until Apollo scope approval and real Clay source/save verification.


## T013: Personal invitation copy and daily research audit
Owner: Codex. Status: done (merged #18). Branch: codex/olympiad-personal-invitations.
Request: Sean authorized tighter personal outreach, reason/fit before identity, last-year $1m grants, and researching today toward20 reviewable drafts. Sending stays held. Prior direct-release waiver applies.
Files: cloud-outreach/copy.ts in both mirrors; tests/cloud-daily.test.cjs; .agents/BOARD.md.
Scope: improve future intake copy, update private unsent drafts separately, audit Clay supply and evidence mapping. No sent-history changes or release of review gate.

T013 validation: TypeScript, production build, focused copy/qualification tests, changed-file ESLint and mirror checks passed. Existing two private ready drafts updated and read back under the unreleased review gate; no sent records modified.


## T014: Qualified draft target and five-minute invitation
Owner: Codex. Status: done (merged #19). Branch: codex/olympiad-qualified-review.
Sean approved fixing the supplier before expanding to40 weekday research attempts, stop at20 qualified ready drafts, existingcredits only; all sends held for review. Prior direct release waiver persists.
Files: both mirrors cloud-outreach/copy.ts, api/outreach-cloud/intake/route.ts; migration20261014162629; focused copy and qualified-review SQL tests; this board.
Scope: real social proof and five-minute call CTA; authoritative40research and20ready guards, no change to20send cap or review release. Private unsent drafts updated separately.

T014 validation: build, TypeScript, copy/qualification tests, changed-file ESLint and mirrors pass. Rollback-only SQL verifies40research ceiling,20ready carryover stop for reservation and intake, persistent review hold and private access. Migration activation waits for a corrected supplier acceptance.


## T015: Preserve sourced evidence punctuation
Owner: Codex. Status: done (merged #20). Branch: codex/olympiad-research-evidence.
Files: bothmirrors cloud-outreach/copy.ts; tests/cloud-daily.test.cjs; thisboard.
The live360SOC recovery proved email-style punctuation checks incorrectly rejected an emdash inside a research quote. Permit source punctuation in evidence/role fields only, retain HTML/newline bounds and all outgoingcopy checks. No send/review release. Existing directrelease waiver applies.

T015 validation: actual held360SOCpayload nowpasses with sourcepunctuation preserved and outgoingcopy dash-free. Fourfocusedtests,TypeScript,build,ESLint andmirrorchecks pass. No privatepayloads committed.

## T016: Gmail drafts with explicit chairman batch approval
Owner: Codex. Status: done (merged #21). Branch: codex/olympiad-gmail-review.
Sean requests automatic Gmail Drafts for qualified outreach, edits in Gmail, then batch approval in chairman portal before cloud sending. Existing direct release waiver applies. No new prospect sends or paid research during implementation.
Files: both mirrors cloud-outreach/{drafts.ts,draft-model.ts}, api/outreach-cloud/{run,send,daily}/route.ts, organizer/DailyCloudOutreach.tsx; targeted gmail_draft_review migration in both trees, focused tests, this board.
Controls: exact draft content approval, edits invalidate approval, new drafts never inherit prior batch approval, preserve suppression/receipts/caps. Private mail stays outside repo.

T016 scope extension authorized by Sean: cloud-outreach/copy.ts and focused draft/copy tests, simplified Clay qualification, and cached-only unsent Gmail examples. No paid research today; all sending held.

## T017: Cloud draft readiness email
Owner: Codex. Status: done (merged #22). Branch: codex/cloud-draft-recap.
Sean authorizes a cloud email to his Saguaros inbox when October 15 drafts reach20 or a17:00 partial recap. Keep all exact-copy approvals held; no research/credits/prospect sends. Existing direct-release waiver applies.
Files: both mirrors cloud-outreach/notifications.ts; targeted cloud_draft_ready_recap migration; focused notification tests; this board. Reuse existing five-minute cloud monitor and idempotent notification ledger. Actual provider charges unavailable must be labeled, never inferred from reservations.

T017 validation: three notification-copy tests, no-send rollback SQL checks (timing,20target,partial cutoff,dedup,authentication,actual counts,approval preservation),TypeScript,Nextbuild,changed-fileESLint andmirrorchecks pass. No research or prospect sends. Production release pending.

## T018: Cloud confirmation for two approved sends
Owner: Codex. Status: done (merged #23). Branch: codex/cloud-send-confirmation.
Sean authorizes one confirmation email to his Saguaros inbox after both remaining approved introductions have exact Gmail Sent and tracker receipts. Reuse cloud monitor; preserve tomorrow approval gates. Existing direct-release waiver applies.
Files: both mirrors cloud-outreach/notifications.ts, cloud_send_confirmation migration, focused notification tests, this board. Candidate identities configured privately after deployment, never committed.

T018 validation: five notification tests, rollback SQL checks for two-receipt gating/dedup/preflight retry/unchanged approvals,TypeScript,Nextbuild,ESLint andmirrorchecks passed. No paid research or prospect send triggered. Cloud activation follows production deployment.

## Cloud research usage recap (Codex, implemented; reporting credentials pending)
- Status: done (merged #24).
- Branch: codex/outreach-usage-recap. Sean authorized actual credit reporting; all new copy remains held. No paid research today.
- Files: mirrored cloud-outreach/usage*.ts, notifications.ts, api/outreach-cloud/run/route.ts, api/outreach-cloud/usage/route.ts, organizer/OutreachUsageSetup.tsx, organizer/OutreachCloudSetup.tsx; mirrored outreach_provider_usage migration; usage tests.
- Implemented in PR #24. Build, types, lint, offline ratios/provider mocks and transactional access checks pass; private production schema applied. Cloud provider verification awaits owner-entered reporting credentials. No paid research or approval changes.


## Reporting connection diagnostics (Codex)
- Status: done (merged #25).
- Branch codex/usage-connection-diagnostics. User attempted key entry but neither saved.
- Files: mirrored cloud-outreach/usage.ts and api/outreach-cloud/usage/route.ts.
- Return only provider, documented endpoint path and HTTP status for rejected reporting reads; never key, response body or arbitrary exception. Preserve all holds and zero paid research.

- Scope includes mirrored organizer/OutreachUsageSetup.tsx: retain encrypted submitted keys on reporting failure; distinguish saved from verified; independently check both providers.

## Apollo reporting cycle parser (Codex)
- Status: done (merged #26).
- Branch codex/apollo-reporting-cycle. Files: mirrored cloud-outreach/usage.ts and private reporting regression test.
- Saved Apollo key returns HTTP200; actual cycle field is start_date. Match verified response and reject invalid dates. No paid research, sends, or approval changes.

## Interested reply preparation
- Status: done (merged #27).
- Codex, branch codex/interested-reply-drafts. Sean authorizes automatic company briefs, manual next steps and unsent personal Gmail replies; no automatic reply sending or paid research.
- Files: mirrored cloud-outreach/interest.ts, api/outreach-cloud/run/route.ts, interested_reply_drafts migration. Preserve notes and existing draft edits, one preparation per prospect, private authenticated worker ledger.

## Interested reply review alerts
- Status: done (merged #28).
- Codex, codex/interest-draft-alerts. Files: mirrored api/outreach-cloud/run/route.ts. Email Sean draft/conversation link and portal next step after draft preparation. Sending approvals unchanged.


## T019: Outreach footer, domain fix and weekend skip
- Owner: Codex. Status: done (merged #29). Branch: codex/outreach-footer-fix.
- Fixed thescasolympiad.com typo; opt-out line + postal address footer from OUTREACH_POSTAL_ADDRESS (intake 503 / send skip when unset); "no thanks" = opted_out; sender skips Arizona weekends. Claude reviewed twice (approved).
- Open: Sean sets OUTREACH_POSTAL_ADDRESS in Vercel Production. Follow-up: decode HTML entities on HTML-only reply fallback; sent-mail record stores pre-footer body.

## Outreach legacy signature normalization
- Owner: Codex. Status: validated, preparing release. Branch: codex/outreach-footer-normalization.
- Sean requested fixing the duplicate signature holding approved Peerlogic; no research credits or new-draft approvals.
- Files: mirrored cloud-outreach/copy.ts; olympiad-public-preview/tests/cloud-daily.test.cjs. Recognize legacy signature with trailing soft opt-out as one footer; preserve approved invitation text.
- Validation: 15 copy/footer tests, TypeScript, Next production build, targeted app ESLint, and mirror check pass. No research calls or new approvals.

## T-011 · Cloud draft verification diagnostics
- **Owner:** Codex · **Status:** doing · **Branch:** `codex/cloud-draft-verification`
- **Files:** mirrored `src/app/olympiad/api/outreach-cloud/{send,verify}/route.ts`, mirrored `cloud-outreach/read-retry.ts`, `olympiad-public-preview/tests/cloud-read-retry.test.cjs`, `.agents/BOARD.md`.
- **Goal:** Diagnose pre-send failures accurately and provide read-only cloud draft verification without paid research or approvals.
- **Log:** Sean authorized direct release; no-send validation only.

- T-011 validation: 21 focused tests, TypeScript, production build, changed-file lint, mirror comparison pass. Read-only live IMAP confirms exact draft body and RFC identity. Original transient failure not reproduced; no-send cloud acceptance follows release. No credits, SMTP calls, or approvals.

## T-012 · Apollo-first cloud draft supply
- **Owner:** Codex · **Status:** doing · **Branch:** `codex/apollo-cloud-drafts`
- **Files:** mirrored `cloud-outreach/apollo*.ts`, `cloud-outreach/notifications.ts`, `api/outreach-cloud/{apollo,research}/route.ts`, `organizer/{OutreachApolloSetup,OutreachUsageSetup}.tsx`; production migration/tests; `.agents/BOARD.md`.
- **Goal:** Weekday bounded contact-first research into held Gmail drafts with actual costs and no credit purchases.
- **Log:** User authorized cloud setup and direct release. Persistent credential entry remains user-controlled.

- T-012: 12 qualification/cost tests, TypeScript/build and hosted rollback tests pass. New rows remain unapproved; no paid calls or sends used for validation. Cloud supply waits for its dedicated scoped Apollo credential.

## T-013 · Cloud research readiness and failure alerts
- Owner: Codex. Status: doing. Branch: codex/apollo-first-run-alerts.
- Scope: notification worker migration, mirrored notifications.ts, focused tests.
- Goal: Email Sean when weekday Apollo drafts are ready or research/export fails; preserve all approval holds. No paid tests.
- Validation: hosted rollback checks cover target readiness, missing start, explicit failures, duplicate alert prevention and unchanged approval state. Copy tests, TypeScript/build and changed-file lint passed. No paid research or prospect sends.

## T014: Raise weekday outreach target to 25
- Authorized by Sean. Apollo target, initial send cap, alert threshold and portal copy move to 25. Lookup cap 40, existing-credit cap 80 and exact-copy approval remain unchanged.
- Validation: 17 tests, typecheck, build, mirrored files, transactional SQL rollback check. No paid provider calls or extra sends.

## Public registration release · October 19, 2026
- Owner: Codex, Olympiad Public Registration. Directly authorized by Sean to open production signup. Branch: codex/public-registration.
- Scope: mirrored captain access helper, signup copy/status, confirmation error; verified-user enrollment migration and transactional regression test.
- Database migration applied to Olympiad: all verified emails eligible, including previously blocked users. Ownership RLS, chairman authorization, approval and directory gates retained.
- Validation: TypeScript/build pass; mirror clean; ESLint matches baseline (13 existing findings, no new findings). Hosted rollback test passes for uninvited registration, unverified exclusion, pending visibility, self-approval denial and cross-captain isolation. No test records retained or emails sent.

## Microsoft captain sign-in · October 19, 2026
- Owner: Codex, Olympiad Public Registration. Sean authorized implementation and production launch. Branch: codex/microsoft-signin.
- Files: mirrored pilot API, captain UI and auth callback; Microsoft route tests and setup/acceptance documentation.
- Implemented identity-only OAuth, disabled-until-configured feature gate, provider-specific fallback and same Auth user/team routing. Six focused tests pass; no new lint issues; mirror matches.
- Blocked on Microsoft Entra administrator Authenticator handoff. Provider is not configured and Microsoft sign-in is not live. Hosted consent and real existing-captain linking must be tested after setup.


## Olympiad policies (Codex, Sean requested)
- Branch: codex/olympiad-policies
- Files: both Olympiad mirrors: privacy/page.tsx, terms/page.tsx, policy.module.css, OlympiadHub.tsx.
- Status: implementing simple account, roster, logo and communications policies; auth unchanged.

## T-014 · Link preview card for the public site
- **Owner:** Claude · **Status:** done · **Branch:** `claude/link-preview`
- **Goal:** Shared links to scottsdaleolympiad.com show a branded preview card (title, blurb, 2026 team photo) in email, texts and LinkedIn.
- **Files:** `olympiad-public-preview/src/app/olympiad/page.tsx`, `olympiad-public-preview/public/olympiad/og-olympiad-2027.jpg`, their `app/` mirrors, `.agents/BOARD.md`.
- **Do:** Open Graph and Twitter card metadata plus a 1200x630 share image. Keep noindex until Sean launches 2027. Announce no 2027 changes.
- **Done when:** tsc and next build pass, mirror in sync, built home page HTML carries the og: and twitter: tags.
- **Log:**
  - Claude: Sean approved the share image and the update (2026-10-27). tsc and build pass; mirror in sync; og:image resolves to https://scottsdaleolympiad.com/olympiad/og-olympiad-2027.jpg in the built HTML. Robots still noindex, nofollow. Merged 2026-10-27.

## T-015 · Event photo carousel on the home page
- **Owner:** Claude · **Status:** done · **Branch:** `claude/home-photo-gallery`
- **Goal:** Show past event photos on the home page, not only under Fundraising, so new visitors see the day.
- **Files:** `olympiad-public-preview/src/app/olympiad/{OlympiadHub.tsx,olympiad.module.css}`, their `app/` mirrors, `.agents/BOARD.md`.
- **Do:** Reuse `EventGallery` in a two column section between "How it works" and "Who will you compete with?". No new photos, no 2027 announcements.
- **Done when:** tsc and next build pass, mirror in sync, desktop and mobile checked on the preview deploy.
- **Log:**
  - Claude: Sean asked about a carousel (2026-10-27). tsc and build pass; mirror in sync. Sean approved the merge (2026-10-27).

## T-016 · Sender stalls after a refused Gmail login
- **Owner:** Claude · **Status:** review · **Branch:** `claude/sender-login-before-send`
- **Goal:** A refused Gmail send login should never stall the queue. On Oct 28 at 9:56 AM AZ, Gmail refused the SMTP login (EAUTH) after the IMAP login worked, and the attempt was recorded as an uncertain send, which blocked all sending.
- **Files:** `olympiad-public-preview/src/app/olympiad/api/outreach-cloud/send/route.ts`, its `app/` mirror, `.agents/BOARD.md`.
- **Do:** Log in to SMTP before `before_send` marks the attempt as sending. A refused login now cancels the reserved attempt with nothing sent and skips the draft error, so the same approved draft retries next run.
- **Done when:** tsc and next build pass, mirror in sync. Today's stuck attempt is released separately in the database (Sean's call).
- **Log:**
  - Claude: Sean asked for a fix (2026-10-28). tsc and build pass; mirror in sync. Overlaps PR #45 and #46 in the same file.

## T-017 · Chairman captain transfer
- Owner Codex · review · codex/transfer-captain
- Files in both trees: organizer dashboard, transfer form and styles, transfer-captain route, 20261216170000 migration.
- Checked Team & captain placement, preview/confirm controls in source, tsc, production build, new-file lint, mirror and rollback-only migration with unauthorized denial. Authenticated transfer and browser verification pending. Apply migration once before deployment. Existing participant links persist. No outreach.

## T-018 · 2027 site redesign (preview)
- Owner Claude · review · claude/optimistic-mccarthy-4s1bue
- Goal: first version's look (Rally for the Valley, bold color, team board), which Sean prefers, with a counting scoreboard and light motion. A newcomer gets it in 30 seconds: what Olympiad is, how to register, who is in, where the portal is. Rounded numbers on public pages (25+ years, ~100 teams, ~$700,000, $2 million+); exact results stay on the leaderboard. Also: interest form, tax-credit page, member referral links. Testimonials and team case studies come later, with real material only. Sean rejected a game, shirt maker and graphic effects as gimmicky; keep motion quiet and lead with real photography.
- Files in both trees: OlympiadHub, home/, event.ts, member-referral.ts, interest-model.ts, api/interest, organizer InterestLeads; date copy in pilot/ and OlympiadStories. Also next.config redirects, calendar file, 20261222180000_team_interest migration and tests.
- Design approved by Sean 2026-12-22. Sean said to publish 2026-12-22; released by merging PR 53. Next: apply the team_interest migration to the isolated Olympiad project; until then the form falls back to a prefilled email. 2027 sponsorship prices still needed from Sean. No outreach is sent by any of this.

## T-019 · Outreach restart: faster reply check, cc Brian
- Owner Claude · done (PR 54, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: get outreach going again (Sean, 2026-12-22). Sending stopped Nov 30 because research never resumed: PR 51 merged, but its database script (20261208150000_apollo_cycle_budget.sql) appears not to have been run. Sean runs it in Supabase.
- Files in both trees: outreach-cloud/run and research routes, cloud-outreach/{model,drafts,notifications}.ts; tests/reply-monitor.test.cjs.
- Change: the reply monitor reads the recent mailbox window once and matches companies in memory instead of about 140 Gmail searches; draft work stops at 120 seconds. Brian Ess is copied on recaps and reply alerts, never on prospect email. Caps, hours, copy and approvals unchanged.
- Follow-up: PR 46 (safety pause) still open and needs its own database script.

## T-020 · Turn on Google search
- Owner Claude · done (PR 55, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: scottsdaleolympiad.com shows up in Google (Sean, 2026-12-22: "Start with Google").
- Files: olympiad page, privacy, terms and new event-schema.ts (both trees); robots.ts, sitemap.ts, next.config.ts (deployed app only); tests/search.test.cjs.
- Home, privacy and terms are searchable. The chairman portal, previews, invite and join links, sign-in and APIs send noindex. /companies stays hidden: older copy marked "outreach preview" with exact figures.
- Follow-up: tax credit, team guide and sponsorship views live behind #links, so Google sees one page. Real addresses for them would let each rank.

## T-021 · Own addresses for tax credit, team guide and sponsorships
- Owner Claude · done (PR 56, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: each topic can be found in Google and shared by link (Sean, 2026-12-22).
- Files: pages.ts, OlympiadHub, OlympiadStories, home/TaxCredit, page.tsx, olympiad.module.css (both trees); tax-credit/, team-guide/, sponsorships/ routes, sitemap.ts, next.config.ts, tests/search.test.cjs (deployed app only).
- /sponsorships stays noindex until 2027 prices replace the 2026 ones; then drop `index: false` and add it to the sitemap. Old # links still work.
- 20726 is Arizona's shared code for designated funds (ADOR 2026 QCO list), not the Saguaros' own, so the page now says to file it with the fund name on the receipt. Sean to confirm the exact fund name.

## T-022 · Outreach safety pause and holiday days off
- Owner Claude · done (PR 57, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: outreach stops itself on a bounce spike or spam complaint, and sends nothing on Dec 24, Dec 25 or Jan 1, Arizona dates (Sean, 2026-12-22). Ports and replaces PR 46.
- Files in both trees: cloud-outreach/{model,safety,safety-model,notifications}.ts, outreach-cloud/{run,send,safety} routes, organizer/{SenderSafety,ProspectTracker}.tsx, 20261222200000_outreach_sender_safeguards.sql; tests/sender-safety.{test.cjs,sql}, reply-monitor and notifications tests, docs/outreach-sender-runbook.md (deployed app only).
- Changes from PR 46: Brian copied on stopped-sender alerts; no alerts on weekends or holidays; a mailbox error alerts only after 10 minutes; mail from saguaros.com never counts as an abuse notice; works before the script is run (holidays on, automatic pause off).
- Order: publish, run 20261222200000 in Supabase, then the restart script 20261208150000.

## T-023 · Stand-in logos for teams without one
- Owner Claude · done (PR 57, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: no blank tiles on the public team wall (Sean, 2026-12-22). Six logos from the companies' own websites; a captain's upload always wins.
- Files in both trees: team-logo-placeholders.ts, api/pilot/route.ts, public/olympiad/teams/; tests/team-logos.test.cjs (deployed app only).
- Captain hub and chairman portal still show these teams as missing a logo. To drop one, delete its line in team-logo-placeholders.ts.
- Database: the live Olympiad project is `nwonwhyyvqgqxigrskqc`. `qbqnbwknywkfqnblagsa` is the internal hub; never run Olympiad scripts there.
- 2026-12-22: Sean connected Supabase; both scripts (safeguards, then cycle budget) applied to the live project. Research and sending resumed the same day. team_interest is still not applied.

## T-024 · Businesses only in automated outreach
- Owner Claude · done (PR 58, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: stop cold intros to charities, schools and government (Sean, 2026-12-22: New Pathways for Youth is a charity partner and got one).
- Files: cloud-outreach/apollo-model.ts (both trees), tests/apollo-cloud.test.cjs. Cause: research never checked organization type.

## T-025 · Copy Brian on every company email
- Owner Claude · done (PR 59, live 2026-12-22) · claude/optimistic-mccarthy-4s1bue
- Goal: Brian can help reply (Sean, 2026-12-22). CC and Reply-To on introductions, follow-ups and prepared reply drafts. Replaces the T-019 rule that kept Brian off company email.
- Files: cloud-outreach/{model,drafts,interest}.ts, api/outreach-cloud/{send,run}/route.ts (both trees), tests.
- Mail from saguaros.com colleagues is recorded as ours, and their out-of-office replies are ignored. No database script.

## T-026 · Introduction email uses the website's figures
- Owner Claude · done · claude/optimistic-mccarthy-4s1bue
- Goal: 25+ years, over $2 million raised, around 100 teams (Sean, 2026-12-22). Was 30 years, $1 million granted, 100 businesses.
- Files: cloud-outreach/{copy,apollo-model}.ts (both trees), tests. Drafts queued before the change keep the old text until they are regenerated in the database after deploy.

## T-027 · Count visits to the public site
- Owner Claude · done (PR 61) · claude/optimistic-mccarthy-4s1bue
- Goal: see whether outreach brings people to the site and to registration (Sean, 2026-12-23).
- Files: olympiad-public-preview/{package.json,package-lock.json}, src/app/{layout,Visits}.tsx, src/app/visit-url.ts, tests/visits.test.cjs, olympiad/privacy (both trees).
- Vercel Web Analytics. Only the public pages are counted, with everything after ? and # removed. The chairman portal, invites, roster links and sign-in are never counted.

## T-028 · Two-way sign-in and live boards
- Owner Claude · done (PR 62, live 2026-12-23) · claude/optimistic-mccarthy-4s1bue
- Goal: captains sign in with Google or an email link only; the home page shows who is in and who is raising the most, live (Sean, 2026-12-23).
- Files: olympiad (both trees): api/pilot, auth/callback, pilot/PilotExperience, home/{HomePage,FundraisingRace,useLive}, Leaderboard, fundraising-model, organizer/{OrganizerDashboard,FundraisingDesk}, privacy, terms; tests/{captain-signin,fundraising-model}.test.cjs; docs/captain-sign-in.md.
- Microsoft sign-in retired (2 finished, about 10 stalled). No database change: the Fundraising tab uses the existing ledger. The 2027 leaderboard stays off until Sean presses Go live.

## T-029 · Automatic answers to club member replies
- Owner Claude · done (PR 63, live 2026-12-23, mode auto) · claude/optimistic-mccarthy-4s1bue
- Goal: when a club member answers Sean's "Olympiad '27" check-in, reply in Sean's approved wording with their own one-pager and textable picture (Sean asked for this, 2026-12-23).
- Files: cloud-outreach/{club,club-model}.ts, api/outreach-cloud/run/route.ts (both trees), tests/{club-reply,reply-monitor}.test.cjs, migration 20261223190000_club_auto_reply.sql (both trees).
- Ships off and does nothing until the migration runs and `olympiad_private.club_reply_settings.mode` is `draft` or `auto`. In `auto` only a short clear yes or "I'll get back to you" sends; all else is an unsent draft. One reply per member, 15 minute wait, 8 AM to 8 PM Arizona every day including holidays (Sean, 2026-12-23), and never after Sean has replied. Member emails and files are loaded into the database, never committed.

## T-030 · Follow-up email names the event date
- Owner Claude · done (PR 65, live 2026-12-28) · claude/followup-date-wording
- Goal: the automated follow-up said the event "isn't until next year", wrong from January 1, 2027. It now gives the date and venue, true any day before the event.
- Files: cloud-outreach/copy.ts and 20261229010000_followup_event_date.sql (both trees), tests/followup-wording.test.cjs (deployed app only).
- Order: merge, wait for the deploy, delete old follow-up drafts in Gmail, then run the migration on the live Olympiad project. Both before Monday, January 4, 2027, the next sending day after New Year's. All of it was done on 2026-12-28 with Sean's approval.

## T-032 · Club member referral leaderboard
- Owner Claude · review · claude/referral-leaderboard
- Goal: show which Saguaros are bringing in teams, toward 150 (started by Sean, 2026-12-28).
- Files: organizer/{OrganizerDashboard,ReferralLeaderboard}.tsx, organizer/referrals.module.css, referral-model.ts, api/referrals (both trees); tests/referral-leaderboard.test.cjs, docs/screenshots (deployed app only).
- New Referrals tab in the chairman portal only. Shows members with a team in and members with none yet, leaving out declined teams (Sean, 2026-12-28: keep it simple). Teams with no saved referral that match a past team tied to a member are suggestions until the chairman confirms. Confirming fills an empty referral only and never replaces one.
- No database change and no email. Browser check used made-up data; a signed-in check on the live portal is still needed.

## T-033 · Squarespace orders on the live leaderboard
- Owner Claude · in progress (go-live) · claude/squarespace-leaderboard
- Goal: the hub sends Olympiad orders to the fundraising leaderboard every 10 minutes; unclear ones wait in the Fundraising tab (started by Sean, 2026-12-28).
- Files, hub: app/src/lib/integrations/{olympiad-leaderboard-model,olympiad-leaderboard-sync,squarespace-order-fields,squarespace-order-ingest,squarespace}.ts, api/cron/olympiad-leaderboard, vercel.json, app/tests. Both trees: olympiad/{fundraising-model.ts,api/pilot,organizer/{FundraisingDesk,SquarespaceOrders}.tsx,organizer/fundraising.module.css}, migration 20261229020000_squarespace_leaderboard.sql. Olympiad only: tests/squarespace-orders.sql, docs/squarespace-leaderboard.md.
- 2026-12-28: PR 67 merged and the migration applied to the live Olympiad database; test passed. Still switched off. Left: key, hub Vercel settings, hub production deploy, switch on, test order. Go-live steps: docs/squarespace-leaderboard.md.
- The hub's production does not deploy from main; its live version was from 2026-08-31 when checked.
- 2026-12-28 follow-up (claude/leaderboard-no-setup, asked for by Sean): no key or hub settings to enter. The hub derives its key and posts to /olympiad/api/squarespace-orders (new, both trees); only its fingerprint goes in the database.
- 2026-12-28 (claude/leaderboard-receive-fix, PR 72): switched on. First run failed on an UPDATE without WHERE; fixed by migration 20261229051700, applied live. First clean delivery 6:45 PM Arizona, 0 orders. Left: Squarespace 2027 items and team list, one real test order and refund, Sean's Go live button.

## T-036 · Wider company search for outreach
- Owner Claude · review · claude/outreach-wider-search
- Goal: the first Apollo search ran out of new companies on 2026-12-29. Add CEOs, managing partners, principals and managing directors across the Valley, plus owners/founders/HR leaders in nine more cities.
- Files: cloud-outreach/{apollo,apollo-model}.ts (both trees), 20261229170000_wider_research_search.sql, tests/apollo-cloud.test.cjs.
- Order: merge, wait for the deploy, then run the migration on the live Olympiad project. It protects 32 companies from cold email and resets the search page to 1. Sending caps are unchanged. Sean approves first.

## T-035 · Company research works again, and every reply is alerted
- Owner Claude · done · claude/outreach-research-fix (PR 71, live and proven Dec 29)
- Goal: from Sean's outreach review (2026-12-28). Research has failed since about December 23, very likely on the 3 second database limit; and only replies read as "interested" were alerted, so "How about Monday?" was missed.
- Files: cloud-outreach/{apollo,model}.ts, api/outreach-cloud/run/route.ts, 20261229030000_research_company_check.sql (all both trees), tests/{reply-monitor.test.cjs,research-company-check.sql}.
- Order: merge, then run the migration on the live Olympiad project. It patches the live function in place and refuses if the text differs. Once it runs, research spends Apollo credits and new introductions go out again under the existing caps. Sean approves both steps.
- The live reply recorder also tracks save-the-date replies and that part is NOT in the repo. Never replace `olympiad_outreach_worker.outreach_cloud_worker` with a repo copy; patch it in place.

# Kick launch
Approved: keep demo + add Kick-only OAuth, channel-scoped commands and timers, signed webhook, persistent timer dispatch. Pilot first; public activation only after live pilot. Runable preview origin auto-configured; production origin must match deployment's WEBSITE_URL and Kick Developer settings.
- [x] Provider credentials supplied via masked form
- [x] Official Kick docs and template API/auth read
- [x] Implement and migrate
- [x] Verify preview UI, real OAuth initiation, security, mock dispatch
- [x] Allowlisted kab1st only, restarted preview; user confirmed Developer redirect and webhook settings
- [ ] Pilot: user authenticates, sends !hello and verifies timer in their channel

## Separate Kick chat sender
Approved: link optional second Kick account independently of owner session, OAuth via existing callback, encrypted credentials, use authorized sender for commands/timers; test in preview without sending real messages.

## Community: Giveaway + Leaderboard
- [x] Approved: owner Studio controls, public viewer page, chat activity leaderboard; defer watch time.
- [x] Implement signed-chat ingestion, deduplication, schema, owner/public RPC, creator/viewer UI.
- [x] Verify lifecycle, permission boundaries, chat deduplication, and existing commands/timers.
- [x] Apply managed DB migration; verify public opt-in and owner endpoints return 401 anonymously.
- [x] Verify creator lifecycle and public ranking search with browser fixtures.
- [ ] Republish via Runable UI and test new chat traffic on the live Kick channel.

## Widget Lab preview
- [x] Approved: `/widgets` interactive checkpoint, new sidebar, six demos; defer real Kick/OBS integration.
- [x] Build and verify widget routes, drafts, preview/test interactions, mobile nav and Studio links.

## Studio / Viewer gate
- [x] User approved two paths, official Kick lookup and all requested Studio destinations visible with unfinished states.
- [x] Verify live Kick lookups for `lexor2k` and `kab1st`, lookup errors, sharing, all 20 Studio items, local drafts and mobile layout.
- [x] Verify anonymous owner RPCs return 401 and signed-in Studio destinations with browser fixtures; build and lint pass.

## Studio tools rollout
- [x] Approved: Song Requests first, then Variables with creator text and built-ins, Audit Log and Logs. Points + Shop charge on approval; limited collaborators and moderation review only; Panels + Emotes PNG and OBS browser source later. Leave VOD Downloader unfinished until official direct download is available.
- [x] Song Requests: `songRequests` owner RPC (status, settings, transition, move), two additive tables; signed Kick `!sr` ingestion with channel scoping, deduplication and limits; Studio pending/queue/history, manual YouTube links only. Verified signed Kick fixtures, owner isolation, 401s, and desktop/mobile UI. Managed migration applied; no live Kick chat or production publish.
- [ ] Next: Variables + Audit Log + Logs.

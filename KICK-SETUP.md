# Kabbot: Kick pilot and release

## Pilot

1. Use the HTTPS Runable preview origin in `WEBSITE_URL` (no path). In Kick → Settings → Developer → Edit Kabbot, register `https://<origin>/api/auth/callback/kick`; turn on **Enable Webhooks** and set `https://<origin>/api/webhooks/kick`.
2. Configure the platform secret values `KICK_CLIENT_ID` and `KICK_CLIENT_SECRET` and retain `BETTER_AUTH_SECRET`; only server code should see these. Set `KICK_PILOT_CHANNEL` to the pilot channel slug (for `kick.com/example`, use `example`); leave `KICK_PUBLIC` unset. Re-start the server after environment changes.
3. Apply migrations against the intended database with `bun run db:migrate` from `packages/web`. Launch the website and the persistent Bun service on the managed Runable platform. The timer loop runs in that service, not in the browser; a sleeping or stopped service cannot send messages.
4. Open `/studio`, sign in using the channel owner's Kick account, then click **Суваг холбох**. Configure `!hello` and a short timer (at least 60 seconds). Confirm the bot replies to the command and sends the timer during a live stream while the browser tab is closed. Confirm disconnect stops both. OAuth sign-out does not disconnect an already-active bot. You can revoke the app from your Kick account as an extra disconnect measure.
5. Preview does not prove real channel delivery. `bun run packages/web/tests/studio.integration.ts` exercises OAuth, authorization, command dispatch, an offline-isolated SQLite DB, signature checks and timers using a mock Kick API; it never sends production messages.

## Public release

Remove the preview-only `KICK_PREVIEW_PROXY_ORIGIN` setting on production. In preview this value is the exact internal HTTPS proxy origin and is accepted only when the Host, browser Fetch Metadata, and canonical Referer agree.

Keep public automation disabled until the pilot passes. Set the published HTTPS Runable origin as `WEBSITE_URL`, then update the Kick Developer callback and webhook to that same origin (avoid pointing the pilot and published sites at different webhook destinations for one Kick app). Keep the database and the Better Auth secret persistent. Test after switching origins, document privacy/data handling and contact details, and check the Kick webhook subscription limits and terms. Only then set `KICK_PUBLIC=true`; repeat OAuth, chat delivery and disconnect tests on the published site. Use a separate Kick Developer App and database for staging if staging needs to remain independently active.

## Link a separate Kick chat account

With the site's `WEBSITE_URL` and both Kick Developer URLs on the same origin, apply the migrations and update the deployed website. No extra OAuth redirect URL is needed. Sign in to Studio as the channel owner and connect the channel. Without signing out of Studio, switch accounts at `kick.com` to the distinct Kick account that will write chat messages. Return to Studio, click **Бот холбох**, and grant `user:read` and `chat:write`. Studio shows the chat account name while channel ownership and event subscriptions remain with the owner. Commands and live timers send as the connected user. The user account must be permitted to chat in the target channel under Kick's chat rules. **Бот салгах** removes stored sender credentials but does not disconnect the channel; the original app-identity send mode is then used. If needed, revoke the authorization from that Kick account too.

## Giveaway and viewer leaderboard

After publishing, open `/studio`, connect the pilot channel, and choose **Giveaway → Нийтэд нээх**. Share `/community/kab1st` with viewers. No new Kick permissions, redirect URLs, or webhooks are needed. Start a round, have viewers type `!join` (one entry per Kick user), then close and draw. The result is displayed on both pages; no automatic chat message is sent. Verify with a viewer account, not the broadcaster or linked bot account. The public leaderboard aggregates verified messages after opt-in, awarding at most one point per viewer every 30 seconds, and does not store message text. Watch time is not tracked.

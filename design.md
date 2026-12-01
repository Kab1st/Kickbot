# Kabbot

Kicklet's Kick-first utility hierarchy inspires the landing page and dashboard, but the visual language and mascot are Kabbot's own. First release is a browser-local demo, no API routes, database tables, or credentials. Site in packages/web only; `/` for landing, `/dashboard/:tab?` for the overview, commands, timers and simulated chat. Browser localStorage stores settings.

Midnight black (#090a09), dark panels (#101110), muted sage text (#a0a49c), neon chartreuse (#afff39), hairline borders (#262822). Use lime sparingly for action, status and key words. Headline in heavy Manrope with tight tracking, body in Manrope, technical section labels and code in monospace. Use Russian/Mongolian Cyrillic-capable fonts. A right-side mascot: vivid soft-edged chartreuse shell, glossy black face, green eyes. Orbit-like pixel accents and technical panel borders lend a gaming control room feel, not a generic SaaS template.

Layout: 1200 px max, 24 px gutters, large left-led typographic hero and widescreen right art, strip of 3 feature modules, footer. Dark integrated dashboard with sidebar and legible operational cards, semantic forms, green focus, responsive stacks under 760 px. One subtle entrance, reduced-motion support. Original brand mark: smiling bot in a lime square.

## Kick connection
Keep the existing site and demo. A separate `/studio` screen uses Kick-only OAuth (Better Auth managed session, one flow for sign-in and sign-up), landing back in the studio. The Kick studio uses the same dark panel and lime action language as the demo. Signed-in channel owners can connect, disconnect and manage channel-scoped settings. Activation is disabled by default outside an explicitly configured pilot channel until live tests are complete. Public landing and browser-local demo remain available without login.

## Separate chat sender
Studio adds a second connection card: the existing channel connection receives events; the optional Kick chat account sends commands and timers. Show the linked sender name and a clear unlink action. Preserve the current dark Studio visual language.
Give signing into Kick as the bot its own visible action in this card, opening Kick in a new tab. Keep OAuth authorization as a separate action so the channel owner's Studio sign-in stays intact.

## Channel community
Creator controls live under Giveaway in Studio with an explicit switch for public stats, state, entry count and a public link. Public `/community/:slug` is a standalone dark Kabbot page with a giveaway card, a searchable top-100 leaderboard, and an outbound Kick chat link. Show public Kick usernames and aggregates only; do not store chat text. No watch time, wagers, payments or automatic chat announcement in this release.

## Widget Lab preview
A two-level creator navigation: icon rail for sections, expandable context sidebar with six widget types and local pins. On mobile use a dismissible drawer. `/widgets/:widget?` adds a studio preview (no API/schema change) in the web package: custom preview stage with grid and framing marks, desktop/mobile crop, right-side inspector, and preview-only test actions. Use Kabbot's dark palette and lime for navigation, with a per-widget accent for simulated overlays. Existing Creator Studio remains the source of truth for Giveaway and controls; other pictured tools appear as labeled roadmap items rather than fake live routes. Persist only drafts and pins in browser storage; no Kick, OBS export or network side effects in this checkpoint.

## Studio / Viewer gate
Keep the Kabbot mascot and lime identity, but make `/` and `/dashboard` one clear gate: Studio for creators, Viewer for everybody. Keep the browser-only sandbox at `/demo/:tab?`; old demo deep links remain valid. Studio takes the reference's dense, single, always-expanded sidebar, with headings only for scanning and a written «Хийгдээгүй» status on unfinished destinations. No category toggles or icon rail in Studio; on small screens the same full list becomes a multi-column directory. Studio sections use direct URLs, and old Studio anchors still work.

Viewer is a public `/viewer/:slug?` route with exact Kick username/URL search and a shareable channel card: Kick banner, avatar, name, live state, description, stream title and category. Only display fields available from official Kick APIs. Use a new public read-only oRPC lookup with a cached server-side app token, bounded request cache and upstream budget; no new table or owner authorization change. Existing opt-in public Ranking and Giveaway remain linked as viewer content; controls remain in Studio. Widget Lab is visibly tagged preview.

## Song Requests
Use the existing Studio directory and dark/lime workspace. Put intake status and the `!sr` command above two operational lanes (pending and ordered queue), followed by compact recent history. Use explicit action labels and stable sequence numbers. On narrow screens stack lanes; show normalized YouTube links without loading thumbnails, embedded players or autoplay.

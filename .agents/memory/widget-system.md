---
name: Instagram Widget System Architecture
description: Key decisions and quirks for the self-hosted Instagram feed widget project
---

## Architecture
- API server: Express 5 at port 8080, built with esbuild, served via `artifacts/api-server`
- Admin: React + Vite + shadcn/ui at port 23744, preview path `/`, proxies `/api` → port 8080
- Widget bundle: Vite library-mode IIFE at `artifacts/widget/dist/widget.js`, served at `/api/widget.js`
- DB: Drizzle ORM + PostgreSQL (Replit managed)

## OAuth flow
- Single Meta App: INSTAGRAM_APP_ID + INSTAGRAM_APP_SECRET secrets
- APP_BASE_URL env var must be set to the Replit dev domain for OAuth callbacks to work
- OAuth flow: `/api/auth/instagram/:widgetId` → Instagram → `/api/auth/instagram/callback`
- State is base64url-encoded JSON `{ widgetId }` passed through OAuth state param
- Exchanges short-lived token for long-lived token via `ig_exchange_token`

### OAuth must use a popup, not in-iframe navigation
The admin runs inside Replit's preview iframe. Navigating the iframe (or an `<a href>`, even with `target="_top"`) to an OAuth provider fails: providers send `X-Frame-Options`/CSP that block framing, and Replit's iframe sandbox blocks top-navigation so `target="_top"` silently does nothing.
**Fix:** open OAuth with `window.open(authUrl, ...)` (sandbox allows `allow-popups`). The callback renders an HTML page that `postMessage`s the result to `window.opener` then self-closes; parent also polls `popup.closed` as a fallback to refresh data.
**Security:** sanitize any reflected query value (e.g. `error`) before putting it in the callback HTML/inline script — it's reflected XSS otherwise. Post with an explicit `targetOrigin` (app origin), and on the parent validate `event.origin` and `event.source`.

### Route ordering: static paths before param paths
`/auth/instagram/callback` MUST be registered before `/auth/instagram/:widgetId`, or Express matches "callback" as a `:widgetId` value. General rule: register specific/static routes before parameterized ones sharing the same prefix.

## Post fetching (account + hashtag)
`refreshPostsIfNeeded` reads the widget's sources and fetches per type:
- **account** source (or no sources at all → default): connected account's own media via `graph.instagram.com/me/media`.
- **hashtag** source: two-step Hashtag Search on `graph.facebook.com` — `ig_hashtag_search?user_id&q` to resolve the tag ID, then `/{hashtagId}/recent_media`. Uses the connected account's `userId` + `accessToken`.

**Hard constraint:** hashtag fetch needs an IG Business/Creator account AND Meta app review for `instagram_basic`+`instagram_manage_insights`. The current OAuth scope (`instagram_business_basic`, Instagram Login product via `graph.instagram.com`) does NOT grant hashtag access — so hashtag fetch returns auth errors until proper permissions are approved. Hashtag media also has no `username` field and is rate-limited to 30 unique tags / user / rolling 7 days.

**Cache correctness rules (don't regress):**
- Fetch helpers return `{ok, posts}` so empty-success is distinct from failure. Conflating them (returning `[]` for both) means a legitimately-empty hashtag never clears stale posts.
- Replace the cache only when ≥1 source succeeded — empty-success IS authoritative and clears it; total failure preserves the old feed.
- On total failure set `updatedAt = now − 55min` (≈5-min retry backoff) instead of `now`, else a transient outage blanks the feed for the full 1-hour throttle window.

## Widget bundle
- Built by `cd artifacts/widget && pnpm run build`
- Output at `artifacts/widget/dist/widget.js` — also copied to `artifacts/api-server/widget-bundle/widget.js`
- API server serves it from both locations; rebuild needed after source changes

**Why:** The widget is an IIFE bundle that must work on any external website without any build tools or framework dependencies.

## Apify scraping path (no OAuth)
- When a widget has no OAuth account connected, `buildPostsPayload` falls back to `refreshByScrapingIfNeeded`
- Requires `APIFY_TOKEN` env secret; silently no-ops if absent
- Actor: `apify~instagram-scraper`, synchronous run endpoint: `POST /v2/acts/{actor}/run-sync-get-dataset-items?token=...&timeout=90`
- Input: `{ directUrls: ["https://www.instagram.com/{username}/"], resultsType: "posts", resultsLimit: 50 }`
- Throttled via `instagram_scrape_state` table (one row per widgetId, `refreshedAt` column); STALE_MS is 2h
- Stale-while-revalidate: refresh is ALWAYS fire-and-forget via `setImmediate` (never blocks the HTTP response — a blocking 50-90s Apify run breaks the Vite proxy/iframe fetch). Empty posts on first load is acceptable; the next request after the run serves cached data.
- Optimistic `refreshedAt` update before the Apify call prevents concurrent duplicate runs
- **Profile header (pic/name/counts) needs a SEPARATE `resultsType: "details"` scrape** — the `posts` scrape returns `ownerUsername`/`ownerFullName` but `ownerProfilePicUrl` is ALWAYS null. `details` returns `profilePicUrl`/`profilePicUrlHD`/`fullName`/`followersCount`/`postsCount`. So refresh does N posts-scrapes + 1 details-scrape (for the primary account source) per window.
- **Non-destructive persistence rule:** on a details-scrape failure, only update `username`+`refreshedAt`; NEVER write the profile fields as null, or one transient Apify miss erases the cached avatar/name/counts and the header regresses to the letter-fallback.
- Profile pic URLs are IG CDN → must go through the `/api/image` proxy (CORP:cross-origin) like post media; widget `proxyMedia()` handles this.
- Dashboard "connected" for scrape widgets: `widgets.ts` `accountConnected = !!oauthAcct || hasScrapeStateOrAccountSource` — do NOT gate on OAuth account alone or scrape-only widgets show "Not connected".

## DB schema
- Tables: widgets, sources, instagram_accounts, widget_configs, instagram_posts, instagram_scrape_state
- Posts are cached and refreshed once per STALE_MS (2h) for both the OAuth path (account `updatedAt`) and the Apify path (scrape_state `refreshedAt`)
- Widget configs stored as JSONB blob in widget_configs table
- `instagram_scrape_state` has widgetId (unique), refreshedAt, username, displayName, profilePicUrl, followerCount, postCount

## Port conflict fix
When restarting the API server workflow fails with EADDRINUSE on 8080, find and kill the stale process:
`ps aux | grep "dist/index.mjs"` then `kill -9 <PID>`

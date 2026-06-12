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

## Widget bundle
- Built by `cd artifacts/widget && pnpm run build`
- Output at `artifacts/widget/dist/widget.js` — also copied to `artifacts/api-server/widget-bundle/widget.js`
- API server serves it from both locations; rebuild needed after source changes

**Why:** The widget is an IIFE bundle that must work on any external website without any build tools or framework dependencies.

## DB schema
- Tables: widgets, sources, instagram_accounts, widget_configs, instagram_posts
- Posts are cached and refreshed if account updatedAt is >1hr old
- Widget configs stored as JSONB blob in widget_configs table

## Port conflict fix
When restarting the API server workflow fails with EADDRINUSE on 8080, find and kill the stale process:
`ps aux | grep "dist/index.mjs"` then `kill -9 <PID>`

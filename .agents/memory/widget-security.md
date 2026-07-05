---
name: Widget platform security & CORS
description: How admin auth, per-path CORS, and CSRF protection are designed on the single-tenant widget API, plus Replit-proxy cookie gotchas.
---

# Widget platform security model

Single-tenant API. Auth = one shared admin password → HMAC-signed httpOnly
session cookie (`wt_session`) → `requireAdmin` middleware gating all management
routes. Fail-fast at boot if `ADMIN_PASSWORD` or `SESSION_SECRET` missing.

## CORS is not an access gate
**Rule:** CORS only stops a *browser* from reading a cross-origin response — the
request still executes server-side. So authorization is enforced by
`requireAdmin` (cookie check), and on top of that an Origin guard rejects
state-changing methods (POST/PUT/PATCH/DELETE) whose `Origin` is present but not
allowlisted.
**Why:** Without the Origin guard, a same-site sibling (e.g. another tenant on a
shared domain like `*.replit.dev`) could ride a SameSite=Lax cookie into a
mutation even though CORS would block reading the reply.
**How to apply:** Requests with no Origin (curl, server-to-server) pass the guard
— the cookie + requireAdmin are still the real gate. Public embed endpoints
(`/widget.js`, `/healthz`, `*/feed`) use `origin:"*"` GET-only; everything else
uses an origin allowlist (built from `APP_BASE_URL` + optional
`ADMIN_ALLOWED_ORIGINS`) with `credentials:true`.

## Replit dev proxy rewrites cookies (non-obvious)
- The Replit HTTPS preview proxy **rewrites `Set-Cookie; SameSite=Lax` to
  `SameSite=None`** by the time it reaches the browser. The origin server still
  emits `Lax` — verify cookie attributes by curling the api-server directly
  (`localhost:PORT`), not through the `$REPLIT_DEV_DOMAIN` proxy.
- Cookies must be **`Secure`** to work through the HTTPS preview proxy. Base the
  `secure` flag on whether `APP_BASE_URL` is HTTPS (and not localhost), **not on
  `NODE_ENV`** — Replit dev serves over HTTPS while `NODE_ENV=development`, so a
  NODE_ENV-only check leaves the dev admin cookie non-Secure.
- Consequence for testing: a `Secure` cookie won't round-trip over plain
  `http://localhost` in curl. Run cookie/login curl tests against
  `https://$REPLIT_DEV_DOMAIN/api/...` (admin Vite proxy forwards `/api` to the
  api-server).
- **auth-kit's built-in `setSessionCookie`/`clearSessionCookie` are NODE_ENV-keyed
  (`secure: NODE_ENV==="production"`), which is WRONG for Replit deploys** — prod
  deployments don't reliably set `NODE_ENV=production`, so the cookie ships
  non-Secure and the prod edge proxy silently strips it → login "just reloads"
  (login 200 but no Set-Cookie, /me 401, UserGate bounces to /login). Fix: set the
  `session_token` cookie yourself app-side with the HTTPS-aware `secure` flag
  (same helper as the admin cookie) at every auth-kit call site (register/login/
  logout/me/magic-verify); do NOT rely on the library's cookie helpers. Symptom is
  invisible to workspace origin-curl (trusted internal path) — only the deployed
  proxy strips it.

## OAuth (Instagram) under auth
The connect flow is split: the **start** route is gated (behind requireAdmin) and
mints an HMAC-signed `state` with a ~10min TTL; the **callback** stays public and
trusts the signed+TTL'd state instead of the cookie, so it never depends on the
cookie surviving the redirect back from Instagram. Callback HTML sanitizes any
reflected `reason` and uses a non-wildcard `postMessage` targetOrigin.

## Admin client credentials
The shared `lib/api-client-react` custom-fetch has `setWithCredentials(true)`
(called once in the admin `main.tsx`) so cookies ride cross-origin calls; a
per-call `credentials` option still wins.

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
- Cookies must be **`Secure`** to work through the HTTPS preview proxy. **Derive
  the `secure` flag from the request's `X-Forwarded-Proto` header** (the Replit
  edge/Cloudflare always sets it to `https`), NOT from env vars. Env-based
  detection is unreliable: `NODE_ENV` is not guaranteed `production` in a Replit
  deployment AND `APP_BASE_URL` may be absent from the deployed runtime — so any
  `NODE_ENV`/`APP_BASE_URL`-keyed `secure` ships the cookie non-Secure in prod,
  the edge proxy strips it, and login "just reloads". Keep env checks only as an
  extra OR-fallback; the request header is the source of truth. (The app process
  sees plain HTTP behind the proxy, so `req.protocol`/`req.secure` alone are also
  insufficient without `trust proxy`.)
- Consequence for testing: a `Secure` cookie won't round-trip over plain
  `http://localhost` in curl. Run cookie/login curl tests against
  `https://$REPLIT_DEV_DOMAIN/api/...` (admin Vite proxy forwards `/api` to the
  api-server).
- **auth-kit's built-in `setSessionCookie`/`clearSessionCookie` are NODE_ENV-keyed
  (`secure: NODE_ENV==="production"`), which is WRONG for Replit deploys.** Set the
  `session_token` cookie yourself app-side at every auth-kit call site (register/
  login/logout/me/magic-verify) with `secure` derived from `X-Forwarded-Proto`
  (see the cookie bullet above); do NOT rely on the library's cookie helpers.
  Symptom of getting `secure` wrong: prod login POST returns **200 with an empty
  Set-Cookie** (proxy stripped the non-Secure cookie), the next `/me` is **401**,
  and the page appears to "just reload". This is invisible to workspace
  origin-curl (trusted internal path) — reproduce by hitting the **published**
  domain and inspecting `getSetCookie()` for the `Secure` attribute.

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

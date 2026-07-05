---
name: Cloudflare strips the session cookie on the proxied apex
description: Why login "just refreshes" on the custom domain but works on .replit.app — a Cloudflare Transform Rule deleting all Set-Cookie
---

# Cloudflare Transform Rule was deleting the login cookie

**Symptom:** on the Cloudflare-proxied custom domain (widgetthingy.com) login
"just refreshes" — the POST /login returns 200 but the browser is never signed
in. Hitting the raw Replit deployment domain (`*.replit.app`) works fine.

**Root cause:** the zone had an `http_response_headers_transform` (Transform)
rule named **"Remove GAESA cookie"** whose first sub-rule matched everything
(`expression: true`) and did `set-cookie: { operation: remove }`. Cloudflare's
set-cookie remove operation strips the **entire** Set-Cookie header, so it
deleted the app's `session_token` cookie along with the noisy `GAESA` infra
cookie. The app never had a chance — the cookie is stripped *after* it leaves
the origin, so no app-side change can fix it.

**Why:** the rule was added to hide the Google/Replit-infra `GAESA` cookie, but
`expression: true` is far too broad — it also nukes real auth cookies.

**How to apply / the fix:** narrow the rule's expression so it excludes the auth
endpoints that set the session cookie. All cookie-setting routes live under
`/api/auth/` (admin `/api/auth/login|logout`, users `/api/auth/user/*`), so:
`not starts_with(http.request.uri.path, "/api/auth/")`. This keeps GAESA
stripped on public/scraped pages (which the Facebook OG fix relies on) while
letting the login cookie pass through.

**Diagnostic technique (do this FIRST for prod cookie/login weirdness on a
custom domain):**
- Compare the proxied apex vs the raw `*.replit.app` origin with a scripted
  fetch and inspect `res.headers.getSetCookie()`. If the origin sets the cookie
  but the apex shows an empty Set-Cookie → a proxy in front is stripping it.
- `cf-cache-status: DYNAMIC` rules out ordinary Cloudflare caching — look at
  Transform Rules / Rulesets instead.
- List the zone config with the CF API: `GET /zones/{zone}/rulesets`, then fetch
  the `http_response_headers_transform` / `http_request_cache_settings`
  entrypoints. (The `CLOUDFLARE_API_TOKEN` secret is scoped: it can read/patch
  rulesets but returned 9109/auth errors on `/pagerules` and
  `/settings/cache_level`.) Patch a single rule with
  `PATCH /zones/{zone}/rulesets/{id}/rules/{rule_id}`.
- Secrets are NOT in the code_execution sandbox `process.env` and `viewEnvVars`
  masks values (returns booleans). Use them from a Node script run via the bash
  tool, where the shell env has the real values — never print the token.

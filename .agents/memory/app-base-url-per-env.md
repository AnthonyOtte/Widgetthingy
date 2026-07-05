---
name: APP_BASE_URL must be per-environment
description: Why APP_BASE_URL cannot live in the "shared" secret scope — it breaks production CORS/CSRF and magic-link email origins
---

# APP_BASE_URL must be scoped per environment (dev vs production)

`APP_BASE_URL` drives TWO security-sensitive things in the api-server:
1. The credentialed-CORS + CSRF `ADMIN_ALLOWLIST` (Origin allowlist) — built once at
   process startup in `routes/index.ts`.
2. `appOrigin()` in `lib/authkit.ts`, which builds the absolute URL emailed in
   magic sign-in links (and the post-verify redirect).

**Rule:** never store `APP_BASE_URL` in the "shared" env scope. It must be the dev
`.replit.dev` domain in `development` and the real custom domain
(`https://widgetthingy.com`) in `production`.

**Why:** a shared value = the same string in both environments. When it held the dev
domain, production (served at widgetthingy.com) rejected its own same-origin sign-in
POST with 403 "Cross-origin request blocked" (browser Origin not in the allowlist),
and any magic link it *did* send pointed at the dev domain. Symptom the user saw:
"Cross-origin request blocked" on the live /login page.

**How to apply:** shared vars can't be overridden per-env — delete from shared, then
re-add to `development` and `production` separately. In production also set
`ADMIN_ALLOWED_ORIGINS` to the sibling origins the admin can be served from
(`https://www.widgetthingy.com,https://widgetthingy.replit.app`) so www / replit.app
visitors aren't blocked. Production env changes only take effect on the next publish;
the dev workflow must be restarted (allowlist is a module-level const read at import).

## Related gotcha: prod users table is separate & starts empty
Deployments use a separate production DB. After publishing the auth code the schema
migrates (users/sessions/login_magic_tokens created) but the users table is EMPTY, so
`request-login-link` for any email returns the generic 200 and sends nothing until an
account exists. First access must go through /register (which logs you in directly);
magic link is for subsequent logins.

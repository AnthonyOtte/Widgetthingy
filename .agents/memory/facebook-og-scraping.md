---
name: Facebook OG scraping 403 on widgetthingy.com
description: Why Facebook Sharing Debugger can report 403 while origin+Cloudflare return 200, and the Cloudflare token's real scope
---

# Facebook 403 when everything returns 200

If the Facebook Sharing Debugger reports `Bad Response Code / 403` for a URL but
direct tests all return 200, the cause is **Facebook's own per-URL error cache
(penalty box)**, NOT your infrastructure.

**How to confirm it's Facebook-side, not infra:**
- Test the Replit origin directly, bypassing Cloudflare:
  `curl --resolve widgetthingy.com:443:34.111.179.208 -A "facebookexternalhit/1.1" https://widgetthingy.com/terms`
- Test via Cloudflare (normal curl with the facebookexternalhit UA).
- If both return 200 with correct OG tags, infra is fine.
- Scrape a cache-busted variant (`/terms?cb=x`) in the debugger — if that returns
  200 but the bare URL stays 403, it's definitively Facebook's stale error cache.

**Why:** After a URL returns real errors repeatedly (it did, before the GFE
cookie/cache fixes), Facebook penalty-boxes it and replays the cached 403 even
after the site is fixed. "Scrape Again" often keeps serving the stale error.
The negative cache clears over time (hours); keep re-scraping the bare URL.

**Do NOT** keep changing Cloudflare/origin config trying to fix a 403 that only
appears in Facebook's debugger while every direct request returns 200.

# Cloudflare API token scope (widgetthingy.com)

The `CLOUDFLARE_API_TOKEN` secret is scoped to **Transform Rules + zone/DNS read
ONLY**. It can create/read response-header transform rules and list DNS/rulesets.
It CANNOT touch: WAF custom rules (`http_request_firewall_custom`), bot_management,
zone settings (security_level, browser_check), or firewall events — all return
auth errors (code 9109 / 10000 / "not authorized"). Use the Cloudflare dashboard
for those, or ask the user for a broader token.

# Replit GFE header injection

Replit's Google Frontend injects `Set-Cookie: GAESA=...` and `cache-control:
private` on every response. Two Cloudflare response-header transform rules handle
it: (1) remove `set-cookie` (all paths), (2) set `cache-control: public,
max-age=3600` on `/terms /privacy /datadeletion` so Facebook can cache OG data.
Both live in ruleset `d8b7110975a04c92923e3b7022ed9c52`
(phase `http_response_headers_transform`).

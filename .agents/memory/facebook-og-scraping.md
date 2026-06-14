---
name: Facebook OG scraping 403 on widgetthingy.com
description: Real root cause of FB debugger 403 (Replit edge blocks FB's external IP at origin) and the proxy-through-Cloudflare fix; Cloudflare token scope
---

# Facebook 403 — REAL root cause (Replit edge blocks FB's external IP)

The Facebook Sharing Debugger reports `Bad Response Code / 403` with an **empty
body** ("The document returned no data") because **Replit's deployment edge
returns a 403 to Facebook's external crawler IP when it hits the Replit origin
directly** (IP `34.111.179.208`). Express itself NEVER returns 403 — the legal
route only ever returns 200 (file found) or 404. The 403 is generated at the edge
*before* the request reaches the app, so it never appears in deployment logs.

**Why direct curl tests were misleading (the key trap):** `curl --resolve
widgetthingy.com:443:34.111.179.208` from the Replit workspace returns 200, but
that request originates *inside Replit's own network*, which the edge trusts. It
is NOT a valid stand-in for Facebook's external request. Do not trust an
"origin-direct" curl from the workspace as proof the origin serves external bots.

**How it was proven (grey-cloud isolation):** set the apex A record to DNS-only
(`proxied:false`) so Facebook is forced straight to the origin with no Cloudflare.
Facebook STILL returned 403 + empty body → the block is the origin/Replit edge,
**not** Cloudflare and **not** a Facebook stale-cache penalty box. Meanwhile a
request through a Cloudflare edge IP (`--resolve widgetthingy.com:443:104.21.81.148`)
returns 200 with correct OG tags.

# The fix: force all Facebook traffic THROUGH Cloudflare

Keep the apex (and www) A records **proxied (orange cloud)**. Cloudflare connects
to the origin from Cloudflare's own IPs, which Replit's edge allows → origin
returns 200 → Facebook gets 200. **DNS-only / grey-cloud is harmful** here — it
re-exposes the origin and guarantees a 403 for Facebook.

**Why FB kept getting 403 even while proxied:** Facebook had the old origin IP
cached (from before the Cloudflare migration) and was bypassing Cloudflare.
Facebook *does* honor DNS re-resolution within minutes (it picked up the origin IP
within ~5 min during the grey-cloud test), so once the apex is proxied and FB's
cache (TTL 300s) expires, FB re-resolves to the Cloudflare IPs and succeeds.
Verify with a fresh cache-busted URL (`/terms?cb=NEW`) a few minutes after
restoring the proxy.

**Required DNS hygiene (all verified clean for this zone):** apex + www are A
records → `34.111.179.208`, both proxied; no unproxied A; no AAAA pointing at the
origin (Cloudflare auto-serves its own IPv6 when proxied); NS delegation is
Cloudflare-only (`dion`/`fiona.ns.cloudflare.com`), zone active, old host
`ns1.dns-h.com` fully replaced — i.e. no split-brain delegation handing FB the
origin IP.

# Cloudflare API token scope (widgetthingy.com)

`CLOUDFLARE_API_TOKEN` (id `3b5c24e1...`) has **Transform Rules edit + DNS
read/EDIT** (DNS write confirmed: can toggle `proxied`). It CANNOT touch WAF custom
rules, bot_management, zone settings (security_level/browser_check), or zone
analytics/firewall events (auth errors 9109/10000). Use the dashboard or a broader
token for those.

# Replit GFE header injection (Cloudflare transform rules)

Replit's Google Frontend injects `Set-Cookie: GAESA=...` and `cache-control:
private`. Two response-header transform rules handle it: (1) remove `set-cookie`
(all paths), (2) set `cache-control: public, max-age=3600` on
`/terms /privacy /datadeletion`. Both live in ruleset
`d8b7110975a04c92923e3b7022ed9c52` (phase `http_response_headers_transform`) and
only apply while the record is **proxied**.

---
name: Instagram CDN images blocked cross-origin (CORP)
description: Why IG/FB CDN images render blank in embedded widgets and the proxy fix
---

# Instagram CDN images blocked cross-origin

Instagram/Facebook CDN media (`*.cdninstagram.com`, `*.fbcdn.net`) is served with the
response header `Cross-Origin-Resource-Policy: same-origin`. A cross-origin `<img>`
pointing directly at those URLs is blocked by the browser with
`net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin` and renders blank. This affects BOTH the
Apify scrape feed and the OAuth Graph feed — both return `cdninstagram/fbcdn` URLs.

**Why it's easy to misdiagnose:** server-side `curl` (and `curl -I`) fetches the image
fine (HTTP 200). The block is purely a browser CORP enforcement, invisible from the shell.
Confirm with `curl -I <cdn-url> | grep -i cross-origin`, not by fetching the bytes.

**Fix:** proxy the media through our own origin. A public `GET /api/image?u=<url>` route
(SSRF-guarded: https only + hostname allowlist for cdninstagram/fbcdn) streams the upstream
body and re-serves it with `Cross-Origin-Resource-Policy: cross-origin`. The widget bundle
has a `proxyMedia(url)` helper that rewrites every cdninstagram/fbcdn media src through
`${API_BASE}/api/image?u=...` (avatars, grid thumbs, popup image/video, profile pics).
`API_BASE` must be absolute in the proxied URL because the widget can run inline (empty src).

**How to apply:** any time you render IG/FB CDN media in an `<img>`/`<video>` on a customer
page, route it through the image proxy. Don't trust a working `curl` as proof it will render.

## Bundle cache-busting for the admin preview
`/api/widget.js` is served with `Cache-Control: public, max-age=3600` (good for customer
embeds). But the admin preview iframe fetches the same URL, so after a bundle fix the
browser serves the STALE bundle for up to an hour and the preview keeps showing the old
behavior. The preview's `buildSrcDoc` appends `?t=<cacheBust>` to the widget.js URL so
each preview mount fetches a fresh bundle. The cache-bust value MUST change per iframe
mount — use `Date.now()`, NOT `previewKey`. `previewKey` starts at 0 and only bumps on
publish, so reusing it served the stale cached bundle for up to an hour and config-driven
changes (e.g. hiding Load More) had no visible effect in preview even though the saved
config was correct. Customer `<script>` embeds are unaffected.

**Why:** verifying a widget fix via screenshot showed blank images even though the served
bundle already contained the fix — it was pure HTTP cache. Same class of bug bit the Load
More toggle later (stale bundle via stable `?t=previewKey`). Cache-bust with a value that
changes every mount when the preview must reflect the latest bundle.

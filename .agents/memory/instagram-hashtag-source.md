---
name: Instagram hashtag widgets need a connected IG Business account
description: Why an Instagram hashtag-source widget renders empty (no posts/images) while account-source widgets work fine.
---

# Instagram hashtag sources require Graph API + connected account

Instagram sources come in two kinds with two DIFFERENT data paths:
- **account** (e.g. `sandtoncentral`) → scraped via **Apify** (public profile). No login
  needed. Writes `instagram_scrape_state` + `instagram_posts`. Works in dev and prod.
- **hashtag** (e.g. `#clarens`) → fetched via the **Instagram Graph API**
  (`ig_hashtag_search` → `recent_media`) in `routes/posts.ts::fetchHashtagMedia`. This
  REQUIRES an OAuth-connected Instagram Business/Creator account token
  (`instagram_accounts.user_id` + `access_token`). There is NO Apify fallback for IG
  hashtags. Instagram's platform only exposes hashtag media through the official API.

**Failure mode:** if `instagram_accounts` is empty (no account connected via the app's
Meta OAuth), a hashtag widget's feed returns `total:0, items:0, meta.account:null` and
renders blank — in EVERY environment, not just prod. This is NOT a Cloudflare, image
proxy, or CDN-expiry problem.

**Why it's easy to misdiagnose as "prod-only / Cloudflare":** the image proxy
(`/api/image`), Cloudflare, and the feed pipeline are all healthy. Confirm by testing an
ACCOUNT-type widget's feed (returns items) + `GET /api/image?u=<valid cdn url>` (returns
200 image through Cloudflare). A hashtag widget failing while an account widget succeeds
= no connected IG account, not infra.

**How to apply:** before debugging blank IG images as infra, check the widget's
`sources.type`. If `hashtag`, verify a row exists in `instagram_accounts` (OAuth). If
not, the fix is connecting an IG Business account — or switching the source to `account`.

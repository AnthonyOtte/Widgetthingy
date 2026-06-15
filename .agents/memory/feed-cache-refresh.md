---
name: Feed cache stale-while-revalidate refresh
description: How widget feeds refresh cached upstream data on read, the atomicity rule for replacing a cache, and where filters/limits are applied.
---

# Feed cache refresh pattern

All widget types refresh their cached upstream data **synchronously on public feed/embed reads** when the cache is older than a per-type stale window (Instagram ~15 min), a stale-while-revalidate throttle keyed off the place/account/company `updatedAt`.

**Rule:** when replacing a whole cached set (delete-all + re-insert), make it atomic or conflict-safe. Never leave a bare `delete` followed by a loop of `insert`s on a code path that public reads hit.

**Why:** refresh runs inline on public reads, so two concurrent stale reads can both refresh and interleave their delete/insert, producing duplicate or half-populated rows; a DB error mid-insert (no transaction) loses the cached set entirely until the next successful refresh.

**How to apply:**
- Google reviews replace: wrapped in a single `db.transaction(...)` (delete + inserts together).
- Instagram posts replace: uses `delete` then `insert(...).onConflictDoNothing()` on the unique IG media id (no transaction, but conflict-safe).
- A failed *upstream* fetch must preserve the stale cache and rewind `updatedAt` so it retries after a short backoff (Instagram: STALE_MS − RETRY_BACKOFF_MS) instead of burning the full stale window. Wrap the refresh body in try/catch so a transient failure serves the stale cache rather than 500-ing the public feed.

# Where filters / limits / sorting are applied

Caches store **raw** upstream items. Per-widget config (keyword show/hide filters, maxPosts, minRating, sorting) is applied at **read / presentation time**, never baked into the cached rows.

**Why:** keeps the cache a faithful upstream mirror, and makes editor config changes take effect on the very next read without waiting for an upstream refresh (which can be up to a full stale window away).

**How to apply:** when adding a new filter/sort/limit, apply it in the read path, not at cache-write.
- Instagram: `showTerms`/`hideTerms`/`maxPosts` applied in `buildPostsPayload` (server, shared by `/posts` admin + `/feed` public). Default config = empty filters + `maxPosts:0`, so existing widgets are unaffected.
- Google reviews & LinkedIn: applied client-side in the widget bundle (`artifacts/widget/src/widget.ts`).
- `source_position` sorting for Instagram is intentionally NOT implemented — no admin UI exposes it and post→source mapping is undefined; only date-desc (the DB order) is honored.

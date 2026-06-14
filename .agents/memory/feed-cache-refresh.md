---
name: Feed cache stale-while-revalidate refresh
description: How widget feeds refresh cached upstream data on read, and the atomicity rule for replacing a cache.
---

# Feed cache refresh pattern

Both widget types refresh their cached upstream data **synchronously on public feed/embed reads** when the cache is older than ~1 hour (a stale-while-revalidate style throttle keyed off the place/account `updatedAt`).

**Rule:** when replacing a whole cached set (delete-all + re-insert), make it atomic or conflict-safe. Never leave a bare `delete` followed by a loop of `insert`s on a code path that public reads hit.

**Why:** refresh runs inline on public reads, so two concurrent stale reads can both refresh and interleave their delete/insert, producing duplicate or half-populated rows; a DB error mid-insert (no transaction) loses the cached set entirely until the next successful refresh.

**How to apply:**
- Google reviews replace: wrapped in a single `db.transaction(...)` (delete + inserts together).
- Instagram posts replace: uses `delete` then `insert(...).onConflictDoNothing()` on the unique IG media id (no transaction, but conflict-safe).
- A failed *upstream* fetch must preserve the stale cache and bump `updatedAt` back ~55min so it retries soon instead of burning the full hour. Wrap the refresh body in try/catch so a transient failure serves the stale cache rather than 500-ing the public feed.

---
name: Apify TikTok actor (apidojo/tiktok-scraper)
description: How the TikTok widget's Apify actor is called and why it returns no data on a free plan
---

# apidojo/tiktok-scraper input contract

The default actor (`APIFY_TIKTOK_ACTOR` override, else `apidojo/tiktok-scraper`)
takes a **small input**: `startUrls` (string list of ANY TikTok URL — video,
photo, user, tag, search, music, location) + `maxItems`. It does NOT read
`profiles` / `hashtags` / `postURLs` / `resultsPerPage` / `limit` /
`shouldDownload*`. Our adapter sends a resilient *superset* including those extra
keys; unknown keys are ignored, and the actor keys off `startUrls`, which we build
correctly per source type (profile→`/@handle`, hashtag→`/tag/x`, video→the URL).

**Why:** the adapter is intentionally actor-agnostic so `APIFY_TIKTOK_ACTOR` can
point at a different scraper without code changes.

# Free-plan block returns a `noResults` sentinel, not an error

On a **free Apify plan** this actor's run SUCCEEDS but its dataset is 10 rows of
`{ "noResults": true }` and the run log says *"The developer of this actor
doesn't allow the use of API in the Free Plan."* So an empty TikTok widget with
a valid source is almost always the paid-plan gate, NOT a bug in our input.

**How to apply:** before debugging the adapter, pull the actor **run log**
(`/v2/actor-runs/{id}/log`) — the dataset alone hides the paywall message. To get
real data, subscribe to the actor's paid plan OR set `APIFY_TIKTOK_ACTOR` to an
actor that works on the current plan. `run-sync-get-dataset-items` can take
~50–120s cold; our `RUN_TIMEOUT_MS` is 120s, so client-side test timeouts (curl
`-m 30`) will abort mid-scrape and log "request aborted" while the server run
continues.

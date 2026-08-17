import { Router } from "express";
import { db } from "@workspace/db";
import {
  instagramPostsTable,
  instagramAccountsTable,
  instagramScrapeStateTable,
  sourcesTable,
  widgetsTable,
  widgetConfigsTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";
import { cacheMediaUrl, deleteStaleMediaObjects } from "../lib/imageCache";

const GRAPH_VERSION = "v21.0";

// Posts are refreshed from Instagram at most once per STALE_MS. On a total
// upstream failure we don't burn the whole window — we rewind updatedAt so the
// next read retries after ~RETRY_BACKOFF_MS instead.
const STALE_MS = 24 * 60 * 60 * 1000; // 24 hours — one Apify run per day per feed
const RETRY_BACKOFF_MS = 5 * 60 * 1000;

// Apify Instagram scraper — fetches public posts by username without OAuth.
// Uses the synchronous run endpoint so we get results in one HTTP call.
// Only enabled when APIFY_TOKEN is set.
const APIFY_TOKEN = process.env.APIFY_TOKEN;
const APIFY_ACTOR = "apify~instagram-scraper";
const APIFY_RUN_TIMEOUT_S = 90;
const APIFY_FETCH_TIMEOUT_MS = 95_000;

type MappedPost = {
  id: string;
  mediaType: string;
  mediaUrl: string;
  thumbnailUrl: string | null;
  permalink: string;
  caption: string | null;
  likeCount: number | null;
  commentsCount: number | null;
  timestamp: string;
  username: string | null;
};

// The persisted Instagram config carries keyword filters and a hard post cap.
// They live in the widget config (not the cached rows) so changing them takes
// effect on the next read without waiting for a cache refresh.
type InstagramFilters = {
  showTerms?: string[];
  hideTerms?: string[];
  maxPosts?: number;
};

// Apply the widget's caption keyword filters and post-count limit. Posts are
// already ordered newest-first by the DB query, so this preserves that order.
function applyInstagramFilters(posts: MappedPost[], filters: InstagramFilters | undefined): MappedPost[] {
  let out = posts;
  const show = (filters?.showTerms ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean);
  const hide = (filters?.hideTerms ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean);

  if (show.length > 0) {
    out = out.filter((p) => {
      const caption = (p.caption ?? "").toLowerCase();
      return show.some((term) => caption.includes(term));
    });
  }
  if (hide.length > 0) {
    out = out.filter((p) => {
      const caption = (p.caption ?? "").toLowerCase();
      return !hide.some((term) => caption.includes(term));
    });
  }

  const max = filters?.maxPosts ?? 0;
  if (max > 0) out = out.slice(0, max);
  return out;
}

type RawPost = {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
  caption?: string;
  like_count?: number;
  comments_count?: number;
  timestamp: string;
  username?: string;
};

// Shape of an item returned by the Apify Instagram scraper actor.
type ApifyItem = {
  id?: string;
  shortCode?: string;
  type?: string; // "Image" | "Video" | "Sidecar"
  url?: string;
  displayUrl?: string;
  videoUrl?: string | null;
  caption?: string | null;
  likesCount?: number | null;
  commentsCount?: number | null;
  timestamp?: string;
  ownerUsername?: string;
  ownerFullName?: string | null;
  ownerProfilePicUrl?: string | null;
};

function mapApifyType(type?: string): "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" {
  if (type === "Video") return "VIDEO";
  if (type === "Sidecar") return "CAROUSEL_ALBUM";
  return "IMAGE";
}

const router = Router();

// Parse pagination query params defensively. An absent/invalid `limit` means
// "no pagination" — we return the full filtered set (preserving the original
// pre-pagination contract). `limit` is clamped so a hostile query can't ask for
// an unbounded slice; `offset` is coerced to a non-negative integer.
export function parseLimit(raw: unknown): number | undefined {
  const v = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.min(50, Math.floor(n));
}

export function parseOffset(raw: unknown): number {
  const v = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

// Build the Instagram feed payload for a widget: refresh from Instagram if the
// cache is stale, then return the cached posts + account summary. Shared by the
// /posts route and the unified /feed route.
//
// Two refresh paths:
//   OAuth  — widget has a connected Instagram account (existing Graph API path)
//   Scrape — widget has account-type sources but no OAuth; fetches via Apify
//
// Pagination: `maxPosts` is applied first as a hard cap (in applyInstagramFilters),
// so `total` and `hasMore` always reflect the capped/filtered set. When `limit`
// is given we slice that set by `offset`; with no `limit` we return everything
// and `hasMore` is false (backward compatible).
export async function buildPostsPayload(
  widgetId: string,
  opts?: { limit?: number; offset?: number }
) {
  const [acct] = await db
    .select()
    .from(instagramAccountsTable)
    .where(eq(instagramAccountsTable.widgetId, widgetId))
    .limit(1);

  if (acct) {
    // OAuth path: refresh via the official Instagram Graph API.
    await refreshPostsIfNeeded(widgetId, acct);
  } else {
    // Scrape path: refresh via Apify (no OAuth token needed).
    await refreshByScrapingIfNeeded(widgetId);
  }

  const posts = await db
    .select()
    .from(instagramPostsTable)
    .where(eq(instagramPostsTable.widgetId, widgetId))
    .orderBy(desc(instagramPostsTable.timestamp));

  // Account info: prefer OAuth data; fall back to cached scrape state.
  let account:
    | {
        username: string;
        displayName: string | null;
        profilePicUrl: string | null;
        followerCount: number | null;
        followingCount: number | null;
        postCount: number | null;
      }
    | undefined;

  if (acct) {
    account = {
      username: acct.username,
      displayName: acct.displayName ?? null,
      profilePicUrl: acct.profilePicUrl ?? null,
      followerCount: acct.followerCount ?? null,
      followingCount: acct.followingCount ?? null,
      postCount: acct.postCount ?? null,
    };
  } else {
    const [scrapeState] = await db
      .select()
      .from(instagramScrapeStateTable)
      .where(eq(instagramScrapeStateTable.widgetId, widgetId))
      .limit(1);
    if (scrapeState?.username) {
      account = {
        username: scrapeState.username,
        displayName: scrapeState.displayName ?? null,
        profilePicUrl: scrapeState.profilePicUrl ?? null,
        followerCount: scrapeState.followerCount ?? null,
        followingCount: null,
        postCount: scrapeState.postCount ?? null,
      };
    }
  }

  const mapped: MappedPost[] = posts.map((p) => ({
    id: p.instagramId,
    mediaType: p.mediaType,
    mediaUrl: p.mediaUrl,
    thumbnailUrl: p.thumbnailUrl ?? null,
    permalink: p.permalink,
    caption: p.caption ?? null,
    likeCount: p.likeCount ?? null,
    commentsCount: p.commentsCount ?? null,
    timestamp: p.timestamp.toISOString(),
    username: p.username ?? null,
  }));

  // Honor the widget's persisted keyword filters + post-count limit at read
  // time. The cache stays raw so config edits apply immediately on the next
  // read instead of waiting for the next upstream refresh.
  const [cfg] = await db
    .select()
    .from(widgetConfigsTable)
    .where(eq(widgetConfigsTable.widgetId, widgetId))
    .limit(1);
  const filters = (cfg?.config as { filters?: InstagramFilters } | undefined)?.filters;
  const filtered = applyInstagramFilters(mapped, filters);

  const total = filtered.length;
  const offset = Math.max(0, opts?.offset ?? 0);
  const hasLimit = typeof opts?.limit === "number" && opts.limit > 0;
  const page = hasLimit ? filtered.slice(offset, offset + opts!.limit!) : filtered;
  const hasMore = hasLimit ? offset + page.length < total : false;

  return {
    posts: page,
    total,
    hasMore,
    account,
  };
}

// GET /widgets/:id/posts
router.get("/widgets/:id/posts", async (req, res) => {
  // Check widget exists
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);

  if (!widget) return res.status(404).json({ error: "Widget not found" });

  return res.json(
    await buildPostsPayload(widget.id, {
      limit: parseLimit(req.query.limit),
      offset: parseOffset(req.query.offset),
    })
  );
});

// A fetch result distinguishes a successful call (even with zero posts) from a
// failure, so we never confuse "this source legitimately has no media" with
// "the API call errored". Only failures should preserve a stale cache.
type FetchResult = { ok: boolean; posts: RawPost[]; quotaExceeded?: boolean };

const FAIL: FetchResult = { ok: false, posts: [] };

// Fetch the connected account's own media (Instagram Login product).
async function fetchAccountMedia(accessToken: string): Promise<FetchResult> {
  try {
    const response = await fetch(
      `https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url,permalink,caption,like_count,comments_count,timestamp,username&access_token=${accessToken}&limit=50`
    );
    if (!response.ok) return FAIL;
    const data = (await response.json()) as { data?: RawPost[] };
    return { ok: true, posts: data.data ?? [] };
  } catch {
    return FAIL;
  }
}

// Fetch recent media for a hashtag via the Hashtag Search API.
// Two steps: resolve the hashtag name to an ID, then read its recent_media edge.
// Requires a connected IG Business/Creator account and approved permissions.
async function fetchHashtagMedia(
  userId: string,
  accessToken: string,
  hashtag: string
): Promise<FetchResult> {
  const tag = hashtag.replace(/^#/, "").trim();
  if (!tag) return { ok: true, posts: [] };
  try {
    const searchUrl = `https://graph.facebook.com/${GRAPH_VERSION}/ig_hashtag_search?user_id=${encodeURIComponent(
      userId
    )}&q=${encodeURIComponent(tag)}&access_token=${accessToken}`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return FAIL;
    const searchData = (await searchRes.json()) as { data?: { id: string }[] };
    const hashtagId = searchData.data?.[0]?.id;
    // No matching hashtag is a valid, empty result — not a failure.
    if (!hashtagId) return { ok: true, posts: [] };

    const mediaUrl = `https://graph.facebook.com/${GRAPH_VERSION}/${hashtagId}/recent_media?user_id=${encodeURIComponent(
      userId
    )}&fields=id,media_type,media_url,thumbnail_url,permalink,caption,comments_count,like_count,timestamp&access_token=${accessToken}&limit=50`;
    const mediaRes = await fetch(mediaUrl);
    if (!mediaRes.ok) return FAIL;
    const mediaData = (await mediaRes.json()) as { data?: RawPost[] };
    return { ok: true, posts: mediaData.data ?? [] };
  } catch {
    return FAIL;
  }
}

// Fetch up to 50 recent posts from a public Instagram profile via Apify.
// No OAuth token is required — Apify scrapes the public web interface.
// Returns FAIL (silently) if APIFY_TOKEN is not configured.
async function fetchByUsernameApify(username: string): Promise<FetchResult> {
  if (!APIFY_TOKEN) return FAIL;
  try {
    const url = [
      `https://api.apify.com/v2/acts/${APIFY_ACTOR}/run-sync-get-dataset-items`,
      `?token=${APIFY_TOKEN}`,
      `&timeout=${APIFY_RUN_TIMEOUT_S}`,
      `&memoryMbytes=256`,
    ].join("");

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        directUrls: [`https://www.instagram.com/${encodeURIComponent(username)}/`],
        resultsType: "posts",
        resultsLimit: 50,
      }),
      signal: AbortSignal.timeout(APIFY_FETCH_TIMEOUT_MS),
    });

    if (!res.ok) return FAIL;

    const body = await res.json();

    // Apify returns a 200 with an error envelope when the account's monthly
    // usage hard limit is exceeded. Detect this and treat it as a quota
    // failure so callers can back off for the rest of the day instead of
    // hammering the API on every request.
    if (
      body &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      (body as Record<string, unknown>).error
    ) {
      const err = (body as { error: { type?: string; message?: string } }).error;
      if (err.type === "platform-feature-disabled" || err.message?.toLowerCase().includes("limit")) {
        return { ...FAIL, quotaExceeded: true };
      }
      return FAIL;
    }

    const items = body as ApifyItem[];
    if (!Array.isArray(items)) return FAIL;

    const posts: RawPost[] = items
      .filter((item) => item.displayUrl || item.videoUrl)
      .map((item) => {
        const isVideo = item.type === "Video";
        return {
          id: item.shortCode ?? item.id ?? nanoid(),
          media_type: mapApifyType(item.type),
          media_url: isVideo
            ? (item.videoUrl ?? item.displayUrl ?? "")
            : (item.displayUrl ?? ""),
          thumbnail_url: isVideo ? (item.displayUrl ?? undefined) : undefined,
          permalink: item.url ?? `https://www.instagram.com/${username}/`,
          caption: item.caption ?? undefined,
          like_count: item.likesCount ?? undefined,
          comments_count: item.commentsCount ?? undefined,
          timestamp: item.timestamp ?? new Date().toISOString(),
          username: item.ownerUsername,
        };
      });

    return { ok: true, posts };
  } catch {
    return FAIL;
  }
}

// Profile-level data returned by the Apify "details" scrape. The "posts"
// resultsType does NOT include the profile picture, so we fetch details
// separately to populate the widget header avatar/name/counts.
type ProfileDetails = {
  username: string;
  displayName: string | null;
  profilePicUrl: string | null;
  followerCount: number | null;
  postCount: number | null;
};

// Shape of an item returned by the Apify Instagram scraper with
// resultsType "details".
type ApifyProfile = {
  username?: string;
  fullName?: string | null;
  profilePicUrl?: string | null;
  profilePicUrlHD?: string | null;
  followersCount?: number | null;
  postsCount?: number | null;
};

// Fetch a public profile's header data (picture, name, counts) via Apify.
// Returns null on any failure so callers can fall back to whatever they
// already have cached.
async function fetchProfileDetailsApify(username: string): Promise<ProfileDetails | null> {
  if (!APIFY_TOKEN) return null;
  try {
    const url = [
      `https://api.apify.com/v2/acts/${APIFY_ACTOR}/run-sync-get-dataset-items`,
      `?token=${APIFY_TOKEN}`,
      `&timeout=${APIFY_RUN_TIMEOUT_S}`,
      `&memoryMbytes=256`,
    ].join("");

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        directUrls: [`https://www.instagram.com/${encodeURIComponent(username)}/`],
        resultsType: "details",
        resultsLimit: 1,
      }),
      signal: AbortSignal.timeout(APIFY_FETCH_TIMEOUT_MS),
    });

    if (!res.ok) return null;

    const items = (await res.json()) as ApifyProfile[];
    const profile = Array.isArray(items) ? items[0] : undefined;
    if (!profile?.username) return null;

    return {
      username: profile.username,
      displayName: profile.fullName ?? null,
      profilePicUrl: profile.profilePicUrlHD ?? profile.profilePicUrl ?? null,
      followerCount: profile.followersCount ?? null,
      postCount: profile.postsCount ?? null,
    };
  } catch {
    return null;
  }
}

async function refreshPostsIfNeeded(
  widgetId: string,
  acct: { accessToken: string; userId: string; username: string; updatedAt: Date }
) {
  // Refresh if cache is older than STALE_MS.
  const staleThreshold = new Date(Date.now() - STALE_MS);
  if (acct.updatedAt > staleThreshold) return;

  try {
    const sources = await db
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, widgetId));

    const hashtagSources = sources.filter((s) => s.type === "hashtag");
    const accountSources = sources.filter((s) => s.type === "account");

    const results: FetchResult[] = [];

    // Pull the connected account's own media if there is an explicit account
    // source, or if no sources are configured at all (default behavior).
    if (accountSources.length > 0 || sources.length === 0) {
      results.push(await fetchAccountMedia(acct.accessToken));
    }

    // Pull recent media for each configured hashtag.
    for (const hs of hashtagSources) {
      results.push(await fetchHashtagMedia(acct.userId, acct.accessToken, hs.value));
    }

    const anySuccess = results.some((r) => r.ok);

    // If every upstream call failed, leave the cached feed untouched and retry
    // soon (don't burn the full stale window on a transient outage).
    if (!anySuccess) {
      await db
        .update(instagramAccountsTable)
        .set({ updatedAt: new Date(Date.now() - (STALE_MS - RETRY_BACKOFF_MS)) })
        .where(eq(instagramAccountsTable.widgetId, widgetId));
      return;
    }

    // Dedupe by Instagram media id, and drop posts with no displayable media.
    const seen = new Set<string>();
    const unique: RawPost[] = [];
    for (const r of results) {
      if (!r.ok) continue;
      for (const post of r.posts) {
        if (!post?.id || seen.has(post.id)) continue;
        if (!post.media_url && !post.thumbnail_url) continue;
        seen.add(post.id);
        unique.push(post);
      }
    }

    // At least one source succeeded, so the new set is authoritative — replace
    // the cache even when it's empty (e.g. a hashtag with no recent media).
    await db
      .delete(instagramPostsTable)
      .where(eq(instagramPostsTable.widgetId, widgetId));

    for (const post of unique) {
      await db
        .insert(instagramPostsTable)
        .values({
          id: nanoid(),
          widgetId,
          instagramId: post.id,
          mediaType: post.media_type,
          mediaUrl: post.media_url || post.thumbnail_url || "",
          thumbnailUrl: post.thumbnail_url ?? null,
          permalink: post.permalink,
          caption: post.caption ?? null,
          likeCount: post.like_count ?? null,
          commentsCount: post.comments_count ?? null,
          timestamp: new Date(post.timestamp),
          username: post.username ?? null,
        })
        .onConflictDoNothing();
    }

    // Successful refresh — throttle the next one to the full STALE_MS window.
    await db
      .update(instagramAccountsTable)
      .set({ updatedAt: new Date() })
      .where(eq(instagramAccountsTable.widgetId, widgetId));
  } catch {
    // Silently ignore refresh errors — serve cached posts
  }
}

// Scrape path: refresh posts for a widget that has account-type sources but
// no OAuth connection. Uses Apify to fetch public posts by username.
//
// Stale-while-revalidate: if the cache has any posts, serve them immediately
// and refresh in the background. On the very first load (empty cache) we block
// so the visitor sees posts straight away (the Apify run typically takes 15-30s).
export async function refreshByScrapingIfNeeded(widgetId: string): Promise<void> {
  if (!APIFY_TOKEN) return;

  const sources = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.widgetId, widgetId))
    .orderBy(sourcesTable.position);

  const accountSources = sources.filter((s) => s.type === "account");
  if (accountSources.length === 0) return;

  // Check the scrape state for throttling (same STALE_MS window as OAuth path).
  const [state] = await db
    .select()
    .from(instagramScrapeStateTable)
    .where(eq(instagramScrapeStateTable.widgetId, widgetId))
    .limit(1);

  const staleThreshold = new Date(Date.now() - STALE_MS);
  if (state && state.refreshedAt > staleThreshold) return;

  // Check whether we have any cached posts to serve while refreshing.
  const [existingPost] = await db
    .select({ id: instagramPostsTable.id })
    .from(instagramPostsTable)
    .where(eq(instagramPostsTable.widgetId, widgetId))
    .limit(1);

  // Mark as refreshing immediately (optimistic update) so concurrent requests
  // don't each trigger their own Apify run while one is already in flight.
  await db
    .insert(instagramScrapeStateTable)
    .values({ id: nanoid(), widgetId, refreshedAt: new Date() })
    .onConflictDoUpdate({
      target: instagramScrapeStateTable.widgetId,
      set: { refreshedAt: new Date() },
    });

  const doRefresh = async () => {
    try {
      const results: FetchResult[] = [];
      let firstUsername: string | undefined;

      for (const src of accountSources) {
        const result = await fetchByUsernameApify(src.value);
        results.push(result);
        if (!firstUsername && result.ok && result.posts[0]?.username) {
          firstUsername = result.posts[0].username;
        }
      }

      const anySuccess = results.some((r) => r.ok);
      const quotaExceeded = results.some((r) => r.quotaExceeded);

      if (!anySuccess) {
        // If Apify's monthly quota is exceeded, back off for the full STALE_MS
        // window (24h) so we don't waste quota-less runs on every request.
        // For other failures, use the shorter RETRY_BACKOFF_MS.
        const backoffMs = quotaExceeded ? STALE_MS : RETRY_BACKOFF_MS;
        await db
          .update(instagramScrapeStateTable)
          .set({ refreshedAt: new Date(Date.now() - (STALE_MS - backoffMs)) })
          .where(eq(instagramScrapeStateTable.widgetId, widgetId));
        return;
      }

      // Dedupe and drop posts with no displayable media.
      const seen = new Set<string>();
      const unique: RawPost[] = [];
      for (const r of results) {
        if (!r.ok) continue;
        for (const post of r.posts) {
          if (!post?.id || seen.has(post.id)) continue;
          if (!post.media_url && !post.thumbnail_url) continue;
          seen.add(post.id);
          unique.push(post);
        }
      }

      // Only replace cached posts when we actually have new ones. If the scrape
      // succeeded but returned zero usable posts (all missing media), preserve
      // the existing cache so the feed never goes blank due to a flaky run.
      if (unique.length === 0) {
        return;
      }

      // Capture the current set of instagram IDs before the DB swap so we can
      // clean up stale GCS objects afterwards (only the ones that are truly gone
      // from the new post set — not any newly uploaded files).
      const oldRows = await db
        .select({ instagramId: instagramPostsTable.instagramId })
        .from(instagramPostsTable)
        .where(eq(instagramPostsTable.widgetId, widgetId));
      const oldInstagramIds = new Set(oldRows.map((r) => r.instagramId));

      // Upload new images to GCS first, BEFORE touching the DB.
      // If the DB swap later fails, the old DB rows are still intact and still
      // point at valid GCS objects (we haven't deleted anything yet). Any
      // freshly uploaded objects that go unreferenced are harmless — they'll
      // be overwritten on the next successful scrape.
      // Per-image failure falls back to the raw CDN URL so no post is silently
      // dropped; the CDN link just has a shorter shelf life until the next scrape.
      const cachedUrls = await Promise.all(
        unique.map(async (post) => {
          const cdnUrl = post.media_url || post.thumbnail_url || "";
          if (!cdnUrl) return cdnUrl;
          const cached = await cacheMediaUrl(widgetId, post.id, cdnUrl);
          return cached ?? cdnUrl;
        }),
      );

      // Atomically replace the post rows. After this point the new URLs are live.
      await db
        .delete(instagramPostsTable)
        .where(eq(instagramPostsTable.widgetId, widgetId));

      for (let i = 0; i < unique.length; i++) {
        const post = unique[i];
        const mediaUrl = cachedUrls[i] || "";
        await db
          .insert(instagramPostsTable)
          .values({
            id: nanoid(),
            widgetId,
            instagramId: post.id,
            mediaType: post.media_type,
            mediaUrl,
            thumbnailUrl: post.thumbnail_url ?? null,
            permalink: post.permalink,
            caption: post.caption ?? null,
            likeCount: post.like_count ?? null,
            commentsCount: post.comments_count ?? null,
            timestamp: new Date(post.timestamp),
            username: post.username ?? null,
          })
          .onConflictDoNothing();
      }

      // DB swap is committed. Now clean up GCS objects for posts that no longer
      // exist in the new set. We only touch truly stale IDs (absent from the new
      // scrape), so newly uploaded objects are never accidentally deleted here.
      const newInstagramIds = new Set(unique.map((p) => p.id));
      const staleIds = [...oldInstagramIds].filter((id) => !newInstagramIds.has(id));
      await deleteStaleMediaObjects(widgetId, staleIds);

      // Persist the profile header data (picture, name, counts). The "posts"
      // scrape doesn't include the profile picture, so fetch profile details
      // for the primary account source. Fall back to the username from the
      // posts (or the source value) if the details scrape fails.
      const primaryUsername = accountSources[0]?.value ?? firstUsername;
      if (primaryUsername) {
        const details = await fetchProfileDetailsApify(primaryUsername);
        // On a successful details fetch, replace all header fields. On failure,
        // preserve the previously cached profile data (picture/name/counts) and
        // only refresh the username + timestamp — never null-clobber good data
        // just because one Apify run missed.
        const set = details
          ? {
              username: details.username,
              displayName: details.displayName,
              profilePicUrl: details.profilePicUrl,
              followerCount: details.followerCount,
              postCount: details.postCount,
              refreshedAt: new Date(),
            }
          : {
              username: firstUsername ?? primaryUsername,
              refreshedAt: new Date(),
            };
        await db
          .update(instagramScrapeStateTable)
          .set(set)
          .where(eq(instagramScrapeStateTable.widgetId, widgetId));
      }
    } catch {
      // Silently ignore errors — serve cached posts.
    }
  };

  // Always fire-and-forget — never block the HTTP response on an Apify run.
  // A blocking 50-90s call breaks the Vite proxy, the widget iframe fetch,
  // and any upstream load balancer. Empty posts on first load is fine;
  // the next request (after the run completes, ~30-60s) serves cached data.
  setImmediate(() => {
    doRefresh().catch(() => {});
  });
}

export default router;

import { Router } from "express";
import { db } from "@workspace/db";
import {
  instagramPostsTable,
  instagramAccountsTable,
  sourcesTable,
  widgetsTable,
  widgetConfigsTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

const GRAPH_VERSION = "v21.0";

// Posts are refreshed from Instagram at most once per STALE_MS. On a total
// upstream failure we don't burn the whole window — we rewind updatedAt so the
// next read retries after ~RETRY_BACKOFF_MS instead.
const STALE_MS = 15 * 60 * 1000;
const RETRY_BACKOFF_MS = 5 * 60 * 1000;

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

  // Try to refresh posts from Instagram if account is connected
  if (acct) {
    await refreshPostsIfNeeded(widgetId, acct);
  }

  const posts = await db
    .select()
    .from(instagramPostsTable)
    .where(eq(instagramPostsTable.widgetId, widgetId))
    .orderBy(desc(instagramPostsTable.timestamp));

  const account = acct
    ? {
        username: acct.username,
        displayName: acct.displayName ?? null,
        profilePicUrl: acct.profilePicUrl ?? null,
        followerCount: acct.followerCount ?? null,
        followingCount: acct.followingCount ?? null,
        postCount: acct.postCount ?? null,
      }
    : undefined;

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
type FetchResult = { ok: boolean; posts: RawPost[] };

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

export default router;

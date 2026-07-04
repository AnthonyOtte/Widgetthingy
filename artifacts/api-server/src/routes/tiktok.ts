import { Router } from "express";
import { db } from "@workspace/db";
import {
  tiktokPostsTable,
  tiktokAccountTable,
  sourcesTable,
  widgetsTable,
} from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  fetchTiktok,
  isTiktokConfigured,
  normalizeProfile,
  normalizeSource,
  type RawTiktokPost,
  type TiktokAuthorMeta,
  type TiktokSourceType,
} from "../lib/tiktok";

const router = Router();

const TIKTOK_SOURCE_TYPES: TiktokSourceType[] = ["profile", "hashtag", "video"];

// A background refresh is throttled to once an hour per widget (stale-while-
// revalidate). A run that fails leaves the cache untouched and rewinds the clock
// so the next stale read retries soon rather than an hour later.
const STALE_MS = 60 * 60 * 1000;
const RETRY_BACKOFF_MS = 5 * 60 * 1000;
// Fetch a bit more than a typical grid so pagination/maxPosts has headroom.
const MAX_POSTS_PER_SOURCE = 30;

type AccountRow = typeof tiktokAccountTable.$inferSelect;
type PostRow = typeof tiktokPostsTable.$inferSelect;
type SourceRow = typeof sourcesTable.$inferSelect;

function accountSummary(a: AccountRow) {
  return {
    handle: a.handle ?? null,
    displayName: a.displayName ?? null,
    avatarUrl: a.avatarUrl ?? null,
    profileUrl: a.profileUrl ?? null,
    followerCount: a.followerCount ?? null,
    videoCount: a.videoCount ?? null,
  };
}

function postOut(p: PostRow) {
  return {
    id: p.id,
    caption: p.caption ?? null,
    postUrl: p.postUrl ?? null,
    coverUrl: p.coverUrl ?? null,
    videoUrl: p.videoUrl ?? null,
    authorName: p.authorName ?? null,
    authorHandle: p.authorHandle ?? null,
    authorAvatarUrl: p.authorAvatarUrl ?? null,
    likeCount: p.likeCount ?? null,
    commentCount: p.commentCount ?? null,
    viewCount: p.viewCount ?? null,
    shareCount: p.shareCount ?? null,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
  };
}

function sourceOut(s: SourceRow) {
  return { id: s.id, type: s.type, value: s.value, position: s.position };
}

// Replace the cached post set for a widget with a fresh pull inside a single
// transaction, so the delete + re-insert is atomic (a concurrent refresh or a
// mid-insert failure can never leave the cache half-populated or duplicated).
async function persistPosts(widgetId: string, posts: RawTiktokPost[]) {
  await db.transaction(async (tx) => {
    await tx.delete(tiktokPostsTable).where(eq(tiktokPostsTable.widgetId, widgetId));
    let pos = 0;
    for (const p of posts) {
      await tx.insert(tiktokPostsTable).values({
        id: nanoid(),
        widgetId,
        postKey: p.postKey,
        caption: p.caption,
        postUrl: p.postUrl,
        coverUrl: p.coverUrl,
        videoUrl: p.videoUrl,
        authorName: p.authorName,
        authorHandle: p.authorHandle,
        authorAvatarUrl: p.authorAvatarUrl,
        likeCount: p.likeCount,
        commentCount: p.commentCount,
        viewCount: p.viewCount,
        shareCount: p.shareCount,
        publishedAt: p.publishedAt ? new Date(p.publishedAt) : null,
        position: pos++,
      });
    }
  });
}

// Upsert the one meta/scrape-state row for a widget and stamp refreshedAt.
async function upsertAccount(
  widgetId: string,
  meta: TiktokAuthorMeta | null,
  refreshedAt: Date
) {
  const set: Record<string, unknown> = { refreshedAt };
  if (meta) {
    if (meta.handle != null) set.handle = meta.handle;
    if (meta.displayName != null) set.displayName = meta.displayName;
    if (meta.avatarUrl != null) set.avatarUrl = meta.avatarUrl;
    if (meta.profileUrl != null) set.profileUrl = meta.profileUrl;
    if (meta.followerCount != null) set.followerCount = meta.followerCount;
    if (meta.videoCount != null) set.videoCount = meta.videoCount;
  }
  await db
    .insert(tiktokAccountTable)
    .values({
      id: nanoid(),
      widgetId,
      refreshedAt,
      handle: meta?.handle ?? null,
      displayName: meta?.displayName ?? null,
      avatarUrl: meta?.avatarUrl ?? null,
      profileUrl: meta?.profileUrl ?? null,
      followerCount: meta?.followerCount ?? null,
      videoCount: meta?.videoCount ?? null,
    })
    .onConflictDoUpdate({ target: tiktokAccountTable.widgetId, set });
}

// Scrape every source for a widget, aggregate + de-duplicate the posts, and
// replace the cache. Returns false if EVERY source failed (so the caller can
// preserve the stale cache and schedule an early retry). A source that simply
// has no posts still counts as a success — we must not confuse "no media" with
// "the API errored", which would needlessly wipe good cached data.
async function scrapeAndPersist(widgetId: string): Promise<boolean> {
  const sources = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.widgetId, widgetId))
    .orderBy(asc(sourcesTable.position));

  if (sources.length === 0) {
    // No sources: clear cache and record an empty account so reads are cheap.
    await persistPosts(widgetId, []);
    await upsertAccount(widgetId, null, new Date());
    return true;
  }

  const aggregated: RawTiktokPost[] = [];
  const seen = new Set<string>();
  let anySuccess = false;
  let profileMeta: TiktokAuthorMeta | null = null;

  for (const src of sources) {
    if (!TIKTOK_SOURCE_TYPES.includes(src.type as TiktokSourceType)) continue;
    const result = await fetchTiktok(
      src.type as TiktokSourceType,
      src.value,
      MAX_POSTS_PER_SOURCE
    );
    if (!result.ok) continue;
    anySuccess = true;
    if (!profileMeta && result.value.author) profileMeta = result.value.author;
    for (const p of result.value.posts) {
      if (seen.has(p.postKey)) continue;
      seen.add(p.postKey);
      aggregated.push(p);
    }
  }

  if (!anySuccess) return false;

  // Newest first when we have timestamps; otherwise preserve source order.
  aggregated.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return tb - ta;
  });

  await persistPosts(widgetId, aggregated);
  await upsertAccount(widgetId, profileMeta, new Date());
  return true;
}

// In-memory guard so a burst of public feed reads can't kick off many concurrent
// Apify runs for the same widget. Cleared when the background refresh settles.
const refreshing = new Set<string>();

// A stale (or first) read triggers a background refresh and immediately serves
// whatever cache exists. Awaiting the Apify run on the read path would hang the
// embed, so we never block a feed read on it.
function refreshInBackground(widgetId: string, account: AccountRow | null) {
  if (refreshing.has(widgetId)) return;
  if (account) {
    const staleThreshold = new Date(Date.now() - STALE_MS);
    if (account.refreshedAt > staleThreshold) return;
  }
  refreshing.add(widgetId);

  // Optimistically stamp refreshedAt so a failing run doesn't retry on every
  // read; a success overwrites it with the real time.
  void upsertAccount(widgetId, null, new Date()).catch(() => {});

  void (async () => {
    try {
      const ok = await scrapeAndPersist(widgetId);
      if (!ok) {
        // Rewind the clock so the next stale read retries after the short
        // backoff instead of waiting a full STALE_MS.
        await db
          .update(tiktokAccountTable)
          .set({ refreshedAt: new Date(Date.now() - (STALE_MS - RETRY_BACKOFF_MS)) })
          .where(eq(tiktokAccountTable.widgetId, widgetId))
          .catch(() => {});
      }
    } catch {
      /* leave cache in place; retried on a later stale read */
    } finally {
      refreshing.delete(widgetId);
    }
  })();
}

export type TiktokPayload = {
  posts: ReturnType<typeof postOut>[];
  total: number;
  account: ReturnType<typeof accountSummary> | null;
};

export async function buildTiktokPayload(widgetId: string): Promise<TiktokPayload> {
  const [account] = await db
    .select()
    .from(tiktokAccountTable)
    .where(eq(tiktokAccountTable.widgetId, widgetId))
    .limit(1);

  if (isTiktokConfigured()) refreshInBackground(widgetId, account ?? null);

  const posts = await db
    .select()
    .from(tiktokPostsTable)
    .where(eq(tiktokPostsTable.widgetId, widgetId))
    .orderBy(asc(tiktokPostsTable.position));

  return {
    posts: posts.map(postOut),
    total: posts.length,
    account: account ? accountSummary(account) : null,
  };
}

// GET /widgets/:id/tiktok-sources
router.get("/widgets/:id/tiktok-sources", async (req, res) => {
  const sources = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.widgetId, req.params.id))
    .orderBy(asc(sourcesTable.position));
  res.json(sources.map(sourceOut));
});

// POST /widgets/:id/tiktok-sources — add a profile/hashtag/video source. Runs a
// synchronous refresh afterward (an admin action) so the live preview has data
// as soon as the call returns.
router.post("/widgets/:id/tiktok-sources", async (req, res) => {
  const { type, value } = req.body ?? {};
  if (!type || !value || typeof value !== "string") {
    return res.status(400).json({ error: "type and value are required" });
  }
  if (!TIKTOK_SOURCE_TYPES.includes(type)) {
    return res.status(400).json({ error: "type must be profile, hashtag, or video" });
  }
  const normalized = normalizeSource(type as TiktokSourceType, value);
  if (!normalized) {
    return res.status(400).json({ error: `Invalid ${type} value` });
  }

  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const existing = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.widgetId, req.params.id));
  const maxPos =
    existing.length > 0 ? Math.max(...existing.map((s) => s.position)) : -1;

  const [source] = await db
    .insert(sourcesTable)
    .values({
      id: nanoid(),
      widgetId: req.params.id,
      type: type as TiktokSourceType,
      value: normalized,
      position: maxPos + 1,
    })
    .returning();

  // Populate the cache synchronously so the admin preview shows posts right away.
  if (isTiktokConfigured()) {
    try {
      await scrapeAndPersist(req.params.id);
    } catch {
      /* the row is saved; a later feed read will retry the scrape */
    }
  }

  return res.status(201).json(sourceOut(source));
});

// PUT /widgets/:id/tiktok-sources/reorder
router.put("/widgets/:id/tiktok-sources/reorder", async (req, res) => {
  const { sourceIds } = req.body ?? {};
  if (!Array.isArray(sourceIds) || sourceIds.some((s) => typeof s !== "string")) {
    return res.status(400).json({ error: "sourceIds must be an array of strings" });
  }
  if (new Set(sourceIds).size !== sourceIds.length) {
    return res.status(400).json({ error: "sourceIds must not contain duplicates" });
  }

  const outcome = await db.transaction(async (tx) => {
    const widget = await tx
      .select({ id: widgetsTable.id })
      .from(widgetsTable)
      .where(eq(widgetsTable.id, req.params.id))
      .limit(1);
    if (widget.length === 0) return { code: 404 as const };

    const existing = await tx
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, req.params.id));

    const existingIds = new Set(existing.map((s) => s.id));
    const sameSet =
      sourceIds.length === existing.length &&
      sourceIds.every((id: string) => existingIds.has(id));
    if (!sameSet) return { code: 400 as const };

    for (let i = 0; i < sourceIds.length; i++) {
      await tx
        .update(sourcesTable)
        .set({ position: i })
        .where(eq(sourcesTable.id, sourceIds[i]));
    }

    const reordered = await tx
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, req.params.id))
      .orderBy(asc(sourcesTable.position));
    return { code: 200 as const, reordered };
  });

  if (outcome.code === 404) return res.status(404).json({ error: "Widget not found" });
  if (outcome.code === 400) {
    return res
      .status(400)
      .json({ error: "sourceIds must contain exactly the widget's current sources" });
  }
  return res.json(outcome.reordered.map(sourceOut));
});

// DELETE /widgets/:id/tiktok-sources/:sourceId — remove a source and re-scrape
// the remaining ones in the background so the cache stops reflecting it.
router.delete("/widgets/:id/tiktok-sources/:sourceId", async (req, res) => {
  await db.delete(sourcesTable).where(eq(sourcesTable.id, req.params.sourceId));
  if (isTiktokConfigured()) refreshInBackground(req.params.id, null);
  res.status(204).send();
});

// GET /widgets/:id/tiktok-posts — cached posts + account summary.
router.get("/widgets/:id/tiktok-posts", async (req, res) => {
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });
  return res.json(await buildTiktokPayload(widget.id));
});

// Re-export so the widget list route can surface connection status without a
// second query shape.
export { normalizeProfile };

export default router;

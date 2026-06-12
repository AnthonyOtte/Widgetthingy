import { Router } from "express";
import { db } from "@workspace/db";
import {
  instagramPostsTable,
  instagramAccountsTable,
  widgetsTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

const router = Router();

// GET /widgets/:id/posts
router.get("/widgets/:id/posts", async (req, res) => {
  // Check widget exists
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);

  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const [acct] = await db
    .select()
    .from(instagramAccountsTable)
    .where(eq(instagramAccountsTable.widgetId, req.params.id))
    .limit(1);

  // Try to refresh posts from Instagram if account is connected
  if (acct) {
    await refreshPostsIfNeeded(req.params.id, acct);
  }

  const posts = await db
    .select()
    .from(instagramPostsTable)
    .where(eq(instagramPostsTable.widgetId, req.params.id))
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

  res.json({
    posts: posts.map((p) => ({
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
    })),
    total: posts.length,
    hasMore: false,
    account,
  });
});

async function refreshPostsIfNeeded(widgetId: string, acct: { accessToken: string; username: string; updatedAt: Date }) {
  // Refresh if cache is older than 1 hour
  const staleThreshold = new Date(Date.now() - 60 * 60 * 1000);
  if (acct.updatedAt > staleThreshold) return;

  try {
    const response = await fetch(
      `https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url,permalink,caption,like_count,comments_count,timestamp,username&access_token=${acct.accessToken}&limit=50`
    );
    if (!response.ok) return;
    const data = await response.json() as { data?: any[] };
    if (!data.data) return;

    // Clear old cached posts
    await db
      .delete(instagramPostsTable)
      .where(eq(instagramPostsTable.widgetId, widgetId));

    // Insert fresh posts
    for (const post of data.data) {
      await db
        .insert(instagramPostsTable)
        .values({
          id: nanoid(),
          widgetId,
          instagramId: post.id,
          mediaType: post.media_type,
          mediaUrl: post.media_url || "",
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

    // Update account updatedAt
    await db
      .update(instagramAccountsTable)
      .set({ updatedAt: new Date() })
      .where(eq(instagramAccountsTable.widgetId, widgetId));
  } catch {
    // Silently ignore refresh errors — serve cached posts
  }
}

export default router;

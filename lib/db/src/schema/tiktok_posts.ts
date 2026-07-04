import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Cached TikTok posts for a widget (mirrors linkedin_posts). Refreshed from the
// Apify actor and replaced wholesale on a successful refresh. `postKey` is the
// stable per-video id used to de-duplicate across sources.
export const tiktokPostsTable = pgTable("tiktok_posts", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull(),
  postKey: text("post_key").notNull(),
  caption: text("caption"),
  postUrl: text("post_url"),
  coverUrl: text("cover_url"),
  videoUrl: text("video_url"),
  authorName: text("author_name"),
  authorHandle: text("author_handle"),
  authorAvatarUrl: text("author_avatar_url"),
  likeCount: integer("like_count"),
  commentCount: integer("comment_count"),
  viewCount: integer("view_count"),
  shareCount: integer("share_count"),
  publishedAt: timestamp("published_at"),
  position: integer("position").notNull().default(0),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
});

export const insertTiktokPostSchema = createInsertSchema(tiktokPostsTable).omit({
  cachedAt: true,
});
export type InsertTiktokPost = z.infer<typeof insertTiktokPostSchema>;
export type TiktokPost = typeof tiktokPostsTable.$inferSelect;

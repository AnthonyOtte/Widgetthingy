import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Cached LinkedIn posts for a widget (mirrors google_reviews). Refreshed from the
// Apify actor and replaced wholesale on a successful refresh.
export const linkedinPostsTable = pgTable("linkedin_posts", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull(),
  postKey: text("post_key").notNull(),
  text: text("text"),
  postUrl: text("post_url"),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  authorName: text("author_name"),
  authorAvatarUrl: text("author_avatar_url"),
  likeCount: integer("like_count"),
  commentCount: integer("comment_count"),
  repostCount: integer("repost_count"),
  relativeTime: text("relative_time"),
  publishedAt: timestamp("published_at"),
  position: integer("position").notNull().default(0),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
});

export const insertLinkedinPostSchema = createInsertSchema(linkedinPostsTable).omit({
  cachedAt: true,
});
export type InsertLinkedinPost = z.infer<typeof insertLinkedinPostSchema>;
export type LinkedinPost = typeof linkedinPostsTable.$inferSelect;

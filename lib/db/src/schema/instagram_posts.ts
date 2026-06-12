import { pgTable, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const instagramPostsTable = pgTable("instagram_posts", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull(),
  instagramId: text("instagram_id").notNull(),
  mediaType: text("media_type", { enum: ["IMAGE", "VIDEO", "CAROUSEL_ALBUM"] }).notNull(),
  mediaUrl: text("media_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  permalink: text("permalink").notNull(),
  caption: text("caption"),
  likeCount: integer("like_count"),
  commentsCount: integer("comments_count"),
  timestamp: timestamp("timestamp").notNull(),
  username: text("username"),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
});

export const insertInstagramPostSchema = createInsertSchema(instagramPostsTable).omit({ cachedAt: true });
export type InsertInstagramPost = z.infer<typeof insertInstagramPostSchema>;
export type InstagramPost = typeof instagramPostsTable.$inferSelect;

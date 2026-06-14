import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Cached Google reviews for a widget (mirrors instagram_posts). Refreshed from
// the Places API and replaced wholesale on a successful refresh.
export const googleReviewsTable = pgTable("google_reviews", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull(),
  reviewKey: text("review_key").notNull(),
  authorName: text("author_name").notNull(),
  authorPhotoUrl: text("author_photo_url"),
  authorUri: text("author_uri"),
  rating: integer("rating").notNull(),
  text: text("text"),
  relativeTime: text("relative_time"),
  publishTime: timestamp("publish_time"),
  language: text("language"),
  position: integer("position").notNull().default(0),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
});

export const insertGoogleReviewSchema = createInsertSchema(googleReviewsTable).omit({
  cachedAt: true,
});
export type InsertGoogleReview = z.infer<typeof insertGoogleReviewSchema>;
export type GoogleReview = typeof googleReviewsTable.$inferSelect;

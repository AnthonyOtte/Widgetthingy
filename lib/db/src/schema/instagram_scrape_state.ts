import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";

export const instagramScrapeStateTable = pgTable("instagram_scrape_state", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().unique(),
  refreshedAt: timestamp("refreshed_at").defaultNow().notNull(),
  username: text("username"),
  displayName: text("display_name"),
  profilePicUrl: text("profile_pic_url"),
  followerCount: integer("follower_count"),
  postCount: integer("post_count"),
});

export type InstagramScrapeState = typeof instagramScrapeStateTable.$inferSelect;

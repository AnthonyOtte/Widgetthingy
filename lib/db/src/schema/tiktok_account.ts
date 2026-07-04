import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";

// One scrape-state / meta row per TikTok widget (mirrors instagram_scrape_state).
// Holds the primary profile's public meta plus `refreshedAt`, which is the
// stale-while-revalidate throttle key for background feed refreshes. TikTok has
// no OAuth/connect step, so this row is created lazily on the first feed read.
export const tiktokAccountTable = pgTable("tiktok_account", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().unique(),
  refreshedAt: timestamp("refreshed_at").defaultNow().notNull(),
  handle: text("handle"),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  profileUrl: text("profile_url"),
  followerCount: integer("follower_count"),
  videoCount: integer("video_count"),
});

export type TiktokAccount = typeof tiktokAccountTable.$inferSelect;

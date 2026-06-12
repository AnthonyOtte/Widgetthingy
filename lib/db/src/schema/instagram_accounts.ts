import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const instagramAccountsTable = pgTable("instagram_accounts", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().unique(),
  accessToken: text("access_token").notNull(),
  tokenExpiresAt: timestamp("token_expires_at"),
  userId: text("user_id").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name"),
  profilePicUrl: text("profile_pic_url"),
  followerCount: integer("follower_count"),
  followingCount: integer("following_count"),
  postCount: integer("post_count"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertInstagramAccountSchema = createInsertSchema(instagramAccountsTable).omit({ createdAt: true, updatedAt: true });
export type InsertInstagramAccount = z.infer<typeof insertInstagramAccountSchema>;
export type InstagramAccount = typeof instagramAccountsTable.$inferSelect;

import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// One connected LinkedIn company/profile per widget (mirrors google_places).
// `profileUrl` is the public company/profile URL the admin pasted — it plays the
// same role placeId does for Google: the stable key we re-pull from upstream.
export const linkedinCompanyTable = pgTable("linkedin_company", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().unique(),
  profileUrl: text("profile_url").notNull(),
  name: text("name").notNull(),
  tagline: text("tagline"),
  logoUrl: text("logo_url"),
  followerCount: integer("follower_count"),
  profileLink: text("profile_link"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertLinkedinCompanySchema = createInsertSchema(linkedinCompanyTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertLinkedinCompany = z.infer<typeof insertLinkedinCompanySchema>;
export type LinkedinCompany = typeof linkedinCompanyTable.$inferSelect;

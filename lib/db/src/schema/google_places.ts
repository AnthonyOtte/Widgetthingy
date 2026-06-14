import { pgTable, text, integer, doublePrecision, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// One connected Google business/place per widget (mirrors instagram_accounts).
export const googlePlacesTable = pgTable("google_places", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().unique(),
  placeId: text("place_id").notNull(),
  name: text("name").notNull(),
  address: text("address"),
  rating: doublePrecision("rating"),
  userRatingsTotal: integer("user_ratings_total"),
  googleMapsUri: text("google_maps_uri"),
  writeReviewUri: text("write_review_uri"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGooglePlaceSchema = createInsertSchema(googlePlacesTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertGooglePlace = z.infer<typeof insertGooglePlaceSchema>;
export type GooglePlace = typeof googlePlacesTable.$inferSelect;

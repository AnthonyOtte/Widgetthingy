import { pgTable, text, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const widgetsTable = pgTable("widgets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type", { enum: ["instagram", "google_reviews", "linkedin", "tiktok"] })
    .notNull()
    .default("instagram"),
  userId: text("user_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type WidgetType = (typeof widgetsTable.$inferSelect)["type"];

export const insertWidgetSchema = createInsertSchema(widgetsTable).omit({ createdAt: true, updatedAt: true });
export const selectWidgetSchema = createSelectSchema(widgetsTable);
export type InsertWidget = z.infer<typeof insertWidgetSchema>;
export type Widget = typeof widgetsTable.$inferSelect;

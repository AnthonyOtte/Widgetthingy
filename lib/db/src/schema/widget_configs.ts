import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const widgetConfigsTable = pgTable("widget_configs", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().unique(),
  config: jsonb("config").notNull().default({}),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertWidgetConfigSchema = createInsertSchema(widgetConfigsTable).omit({ updatedAt: true });
export type InsertWidgetConfig = z.infer<typeof insertWidgetConfigSchema>;
export type WidgetConfig = typeof widgetConfigsTable.$inferSelect;

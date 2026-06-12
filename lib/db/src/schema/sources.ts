import { pgTable, text, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { widgetsTable } from "./widgets";

export const sourcesTable = pgTable("sources", {
  id: text("id").primaryKey(),
  widgetId: text("widget_id").notNull().references(() => widgetsTable.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["account", "hashtag"] }).notNull(),
  value: text("value").notNull(),
  position: integer("position").notNull().default(0),
});

export const insertSourceSchema = createInsertSchema(sourcesTable).omit({ id: true });
export type InsertSource = z.infer<typeof insertSourceSchema>;
export type Source = typeof sourcesTable.$inferSelect;

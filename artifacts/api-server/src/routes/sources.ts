import { Router } from "express";
import { db } from "@workspace/db";
import { sourcesTable, widgetsTable } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { nanoid } from "nanoid";

const router = Router();

// GET /widgets/:id/sources
router.get("/widgets/:id/sources", async (req, res) => {
  const sources = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.widgetId, req.params.id))
    .orderBy(asc(sourcesTable.position));

  res.json(
    sources.map((s) => ({
      id: s.id,
      type: s.type,
      value: s.value,
      position: s.position,
    }))
  );
});

// POST /widgets/:id/sources
router.post("/widgets/:id/sources", async (req, res) => {
  const { type, value } = req.body;
  if (!type || !value) {
    return res.status(400).json({ error: "type and value are required" });
  }
  if (!["account", "hashtag"].includes(type)) {
    return res.status(400).json({ error: "type must be account or hashtag" });
  }

  // check widget exists
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  // get max position
  const existing = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.widgetId, req.params.id));
  const maxPos = existing.length > 0 ? Math.max(...existing.map((s) => s.position)) : -1;

  const [source] = await db
    .insert(sourcesTable)
    .values({
      id: nanoid(),
      widgetId: req.params.id,
      type: type as "account" | "hashtag",
      value: value.trim(),
      position: maxPos + 1,
    })
    .returning();

  return res.status(201).json({
    id: source.id,
    type: source.type,
    value: source.value,
    position: source.position,
  });
});

// PUT /widgets/:id/sources/reorder
router.put("/widgets/:id/sources/reorder", async (req, res) => {
  const { sourceIds } = req.body;
  if (!Array.isArray(sourceIds) || sourceIds.some((s) => typeof s !== "string")) {
    return res.status(400).json({ error: "sourceIds must be an array of strings" });
  }
  if (new Set(sourceIds).size !== sourceIds.length) {
    return res.status(400).json({ error: "sourceIds must not contain duplicates" });
  }

  // Read, validate, and write inside a single transaction so a concurrent
  // add/remove/reorder can't slip between the existence check and the position
  // updates and leave the rows in an inconsistent order.
  const outcome = await db.transaction(async (tx) => {
    const widget = await tx
      .select({ id: widgetsTable.id })
      .from(widgetsTable)
      .where(eq(widgetsTable.id, req.params.id))
      .limit(1);
    if (widget.length === 0) return { code: 404 as const };

    const existing = await tx
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, req.params.id));

    const existingIds = new Set(existing.map((s) => s.id));
    const sameSet =
      sourceIds.length === existing.length &&
      sourceIds.every((id: string) => existingIds.has(id));
    if (!sameSet) return { code: 400 as const };

    for (let i = 0; i < sourceIds.length; i++) {
      await tx
        .update(sourcesTable)
        .set({ position: i })
        .where(eq(sourcesTable.id, sourceIds[i]));
    }

    const reordered = await tx
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, req.params.id))
      .orderBy(asc(sourcesTable.position));
    return { code: 200 as const, reordered };
  });

  if (outcome.code === 404) {
    return res.status(404).json({ error: "Widget not found" });
  }
  if (outcome.code === 400) {
    return res
      .status(400)
      .json({ error: "sourceIds must contain exactly the widget's current sources" });
  }

  return res.json(
    outcome.reordered.map((s) => ({
      id: s.id,
      type: s.type,
      value: s.value,
      position: s.position,
    }))
  );
});

// DELETE /widgets/:id/sources/:sourceId
router.delete("/widgets/:id/sources/:sourceId", async (req, res) => {
  await db
    .delete(sourcesTable)
    .where(eq(sourcesTable.id, req.params.sourceId));
  res.status(204).send();
});

export default router;

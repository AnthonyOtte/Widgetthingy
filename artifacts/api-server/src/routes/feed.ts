import { Router } from "express";
import { db } from "@workspace/db";
import { widgetsTable, widgetConfigsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { buildPostsPayload, parseLimit, parseOffset } from "./posts";
import { buildReviewsPayload } from "./google";
import { buildLinkedinPayload } from "./linkedin";
import { buildTiktokPayload } from "./tiktok";
import { defaultConfigForType } from "./widgets";

const router = Router();

// GET /widgets/:id/feed — single, type-aware payload the embeddable bundle uses.
// Returns { type, config, items, meta } so one /api/widget.js can render either
// an Instagram feed or a Google Reviews block from a single request.
router.get("/widgets/:id/feed", async (req, res) => {
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const [cfg] = await db
    .select()
    .from(widgetConfigsTable)
    .where(eq(widgetConfigsTable.widgetId, widget.id))
    .limit(1);
  const config = cfg?.config ?? defaultConfigForType(widget.type);

  if (widget.type === "google_reviews") {
    const payload = await buildReviewsPayload(widget.id);
    return res.json({
      type: widget.type,
      config,
      items: payload.reviews,
      meta: { place: payload.place },
      total: payload.total,
    });
  }

  if (widget.type === "linkedin") {
    const payload = await buildLinkedinPayload(widget.id);
    return res.json({
      type: widget.type,
      config,
      items: payload.posts,
      meta: { company: payload.company },
      total: payload.total,
    });
  }

  if (widget.type === "tiktok") {
    const payload = await buildTiktokPayload(widget.id);
    return res.json({
      type: widget.type,
      config,
      items: payload.posts,
      meta: { tiktok: payload.account },
      total: payload.total,
    });
  }

  const payload = await buildPostsPayload(widget.id, {
    limit: parseLimit(req.query.limit),
    offset: parseOffset(req.query.offset),
  });
  return res.json({
    type: widget.type,
    config,
    items: payload.posts,
    meta: { account: payload.account ?? null },
    total: payload.total,
    hasMore: payload.hasMore,
  });
});

export default router;

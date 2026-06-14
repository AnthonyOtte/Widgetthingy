import { Router } from "express";
import { db } from "@workspace/db";
import {
  googlePlacesTable,
  googleReviewsTable,
  widgetsTable,
} from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  searchPlaces,
  fetchPlaceDetails,
  isPlacesConfigured,
  isValidPlaceId,
  buildWriteReviewUri,
  type PlaceDetails,
} from "../lib/google";

const router = Router();

type PlaceRow = typeof googlePlacesTable.$inferSelect;
type ReviewRow = typeof googleReviewsTable.$inferSelect;

function placeSummary(p: PlaceRow) {
  return {
    placeId: p.placeId,
    name: p.name,
    address: p.address ?? null,
    rating: p.rating ?? null,
    userRatingsTotal: p.userRatingsTotal ?? null,
    googleMapsUri: p.googleMapsUri ?? null,
    writeReviewUri: p.writeReviewUri ?? buildWriteReviewUri(p.placeId),
  };
}

function reviewOut(r: ReviewRow) {
  return {
    id: r.id,
    authorName: r.authorName,
    authorPhotoUrl: r.authorPhotoUrl ?? null,
    authorUri: r.authorUri ?? null,
    rating: r.rating,
    text: r.text ?? null,
    relativeTime: r.relativeTime ?? null,
    publishTime: r.publishTime ? r.publishTime.toISOString() : null,
    language: r.language ?? null,
  };
}

// Replace the cached review set for a widget with a fresh pull. Done in a single
// transaction so the delete + re-insert is atomic: a failure mid-insert (or a
// concurrent refresh) can never leave the cache half-populated or duplicated.
async function persistReviews(widgetId: string, reviews: PlaceDetails["reviews"]) {
  await db.transaction(async (tx) => {
    await tx.delete(googleReviewsTable).where(eq(googleReviewsTable.widgetId, widgetId));
    let pos = 0;
    for (const r of reviews) {
      await tx.insert(googleReviewsTable).values({
        id: nanoid(),
        widgetId,
        reviewKey: r.reviewKey,
        authorName: r.authorName,
        authorPhotoUrl: r.authorPhotoUrl,
        authorUri: r.authorUri,
        rating: r.rating,
        text: r.text,
        relativeTime: r.relativeTime,
        publishTime: r.publishTime ? new Date(r.publishTime) : null,
        language: r.language,
        position: pos++,
      });
    }
  });
}

async function applyDetails(placeRowId: string, widgetId: string, d: PlaceDetails) {
  await db
    .update(googlePlacesTable)
    .set({
      placeId: d.placeId,
      name: d.name,
      address: d.address,
      rating: d.rating,
      userRatingsTotal: d.userRatingsTotal,
      googleMapsUri: d.googleMapsUri,
      writeReviewUri: buildWriteReviewUri(d.placeId),
      updatedAt: new Date(),
    })
    .where(eq(googlePlacesTable.id, placeRowId));
  await persistReviews(widgetId, d.reviews);
}

// Refresh the place rating + reviews if the cache is older than 1 hour. Mirrors
// the Instagram post refresh: a failed upstream call leaves the stale cache in
// place and is retried soon rather than burning the full hour.
async function refreshReviewsIfNeeded(place: PlaceRow) {
  const staleThreshold = new Date(Date.now() - 60 * 60 * 1000);
  if (place.updatedAt > staleThreshold) return;

  try {
    const result = await fetchPlaceDetails(place.placeId);
    if (!result.ok) {
      await db
        .update(googlePlacesTable)
        .set({ updatedAt: new Date(Date.now() - 55 * 60 * 1000) })
        .where(eq(googlePlacesTable.id, place.id));
      return;
    }
    await applyDetails(place.id, place.widgetId, result.value);
  } catch {
    // Refresh failed (e.g. a transient DB error) — leave the cached reviews in
    // place and serve them rather than failing the public feed/embed.
  }
}

export type ReviewsPayload = {
  reviews: ReturnType<typeof reviewOut>[];
  total: number;
  place: ReturnType<typeof placeSummary> | null;
};

export async function buildReviewsPayload(widgetId: string): Promise<ReviewsPayload> {
  const [place] = await db
    .select()
    .from(googlePlacesTable)
    .where(eq(googlePlacesTable.widgetId, widgetId))
    .limit(1);

  if (place) await refreshReviewsIfNeeded(place);

  const [fresh] = place
    ? await db
        .select()
        .from(googlePlacesTable)
        .where(eq(googlePlacesTable.widgetId, widgetId))
        .limit(1)
    : [undefined];

  const reviews = await db
    .select()
    .from(googleReviewsTable)
    .where(eq(googleReviewsTable.widgetId, widgetId))
    .orderBy(asc(googleReviewsTable.position));

  return {
    reviews: reviews.map(reviewOut),
    total: reviews.length,
    place: fresh ? placeSummary(fresh) : null,
  };
}

// GET /places/search?q=... — resolve a business name to candidates. Not scoped
// to a widget: searching for a place is independent of which widget will use it.
router.get("/places/search", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) return res.json([]);
  if (q.length > 200) return res.status(400).json({ error: "query too long" });
  if (!isPlacesConfigured()) {
    return res.status(503).json({ error: "Google Places API key not configured" });
  }
  const result = await searchPlaces(q);
  if (!result.ok) return res.status(502).json({ error: "Google place search failed" });
  return res.json(result.value);
});

// PUT /widgets/:id/place — connect a place id and fetch its details + reviews.
router.put("/widgets/:id/place", async (req, res) => {
  const { placeId } = req.body ?? {};
  if (!placeId || typeof placeId !== "string" || !isValidPlaceId(placeId)) {
    return res.status(400).json({ error: "valid placeId is required" });
  }
  if (!isPlacesConfigured()) {
    return res.status(503).json({ error: "Google Places API key not configured" });
  }

  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const result = await fetchPlaceDetails(placeId);
  if (!result.ok) {
    return res.status(502).json({ error: "Could not fetch place details from Google" });
  }
  const d = result.value;

  const [existing] = await db
    .select()
    .from(googlePlacesTable)
    .where(eq(googlePlacesTable.widgetId, widget.id))
    .limit(1);

  let rowId: string;
  if (existing) {
    rowId = existing.id;
    await applyDetails(rowId, widget.id, d);
  } else {
    rowId = nanoid();
    await db.insert(googlePlacesTable).values({
      id: rowId,
      widgetId: widget.id,
      placeId: d.placeId,
      name: d.name,
      address: d.address,
      rating: d.rating,
      userRatingsTotal: d.userRatingsTotal,
      googleMapsUri: d.googleMapsUri,
      writeReviewUri: buildWriteReviewUri(d.placeId),
    });
    await persistReviews(widget.id, d.reviews);
  }

  const [fresh] = await db
    .select()
    .from(googlePlacesTable)
    .where(eq(googlePlacesTable.id, rowId))
    .limit(1);

  return res.json(placeSummary(fresh));
});

// GET /widgets/:id/place — connected place summary.
router.get("/widgets/:id/place", async (req, res) => {
  const [place] = await db
    .select()
    .from(googlePlacesTable)
    .where(eq(googlePlacesTable.widgetId, req.params.id))
    .limit(1);
  if (!place) return res.status(404).json({ error: "No place connected" });
  return res.json(placeSummary(place));
});

// DELETE /widgets/:id/place — disconnect place and clear cached reviews.
router.delete("/widgets/:id/place", async (req, res) => {
  await db.delete(googleReviewsTable).where(eq(googleReviewsTable.widgetId, req.params.id));
  await db.delete(googlePlacesTable).where(eq(googlePlacesTable.widgetId, req.params.id));
  return res.status(204).send();
});

// GET /widgets/:id/reviews — cached reviews + place summary (refreshes if stale).
router.get("/widgets/:id/reviews", async (req, res) => {
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  return res.json(await buildReviewsPayload(widget.id));
});

export default router;

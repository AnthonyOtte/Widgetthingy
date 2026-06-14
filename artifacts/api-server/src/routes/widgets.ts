import { Router } from "express";
import { db } from "@workspace/db";
import {
  widgetsTable,
  widgetConfigsTable,
  instagramAccountsTable,
  googlePlacesTable,
  type WidgetType,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

const router = Router();

const WIDGET_TYPES = ["instagram", "google_reviews"] as const;

type WidgetRow = typeof widgetsTable.$inferSelect;
type AcctRow = typeof instagramAccountsTable.$inferSelect;
type PlaceRow = typeof googlePlacesTable.$inferSelect;

// A single response shape for every widget, carrying the discriminating `type`
// plus connection summaries for whichever source applies. The admin branches on
// `type` to decide which fields are meaningful.
function widgetResponse(
  widget: WidgetRow,
  acct?: AcctRow | null,
  place?: PlaceRow | null
) {
  return {
    id: widget.id,
    name: widget.name,
    type: widget.type,
    createdAt: widget.createdAt.toISOString(),
    accountConnected: !!acct,
    accountUsername: acct?.username ?? null,
    accountProfilePic: acct?.profilePicUrl ?? null,
    placeConnected: !!place,
    placeName: place?.name ?? null,
    placeRating: place?.rating ?? null,
    placeReviewCount: place?.userRatingsTotal ?? null,
  };
}

// GET /widgets - list all
router.get("/widgets", async (_req, res) => {
  try {
    const widgets = await db
      .select()
      .from(widgetsTable)
      .orderBy(desc(widgetsTable.createdAt));

    const accountMap = await db
      .select()
      .from(instagramAccountsTable)
      .then((rows) => Object.fromEntries(rows.map((r) => [r.widgetId, r])));

    const placeMap = await db
      .select()
      .from(googlePlacesTable)
      .then((rows) => Object.fromEntries(rows.map((r) => [r.widgetId, r])));

    res.json(
      widgets.map((w) => widgetResponse(w, accountMap[w.id], placeMap[w.id]))
    );
  } catch (err) {
    res.status(500).json({ error: "Failed to list widgets" });
  }
});

// POST /widgets - create
router.post("/widgets", async (req, res) => {
  const { name, type } = req.body;
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "name is required" });
  }
  const widgetType: WidgetType = WIDGET_TYPES.includes(type) ? type : "instagram";

  const id = nanoid();
  try {
    const [widget] = await db
      .insert(widgetsTable)
      .values({ id, name: name.trim(), type: widgetType })
      .returning();

    // create default config appropriate to the widget type
    await db
      .insert(widgetConfigsTable)
      .values({
        id: nanoid(),
        widgetId: id,
        config: defaultConfigForType(widgetType),
      })
      .onConflictDoNothing();

    return res.status(201).json(widgetResponse(widget));
  } catch (err) {
    return res.status(500).json({ error: "Failed to create widget" });
  }
});

// GET /widgets/:id
router.get("/widgets/:id", async (req, res) => {
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);

  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const [acct, place] = await Promise.all([
    db
      .select()
      .from(instagramAccountsTable)
      .where(eq(instagramAccountsTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
    db
      .select()
      .from(googlePlacesTable)
      .where(eq(googlePlacesTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
  ]);

  return res.json(widgetResponse(widget, acct, place));
});

// PUT /widgets/:id - update name
router.put("/widgets/:id", async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "name is required" });
  }

  const [widget] = await db
    .update(widgetsTable)
    .set({ name: name.trim(), updatedAt: new Date() })
    .where(eq(widgetsTable.id, req.params.id))
    .returning();

  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const [acct, place] = await Promise.all([
    db
      .select()
      .from(instagramAccountsTable)
      .where(eq(instagramAccountsTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
    db
      .select()
      .from(googlePlacesTable)
      .where(eq(googlePlacesTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
  ]);

  return res.json(widgetResponse(widget, acct, place));
});

// DELETE /widgets/:id
router.delete("/widgets/:id", async (req, res) => {
  await db.delete(widgetsTable).where(eq(widgetsTable.id, req.params.id));
  res.status(204).send();
});

// GET /widgets/:id/config
router.get("/widgets/:id/config", async (req, res) => {
  let [cfg] = await db
    .select()
    .from(widgetConfigsTable)
    .where(eq(widgetConfigsTable.widgetId, req.params.id))
    .limit(1);

  if (!cfg) {
    // widget must exist
    const [widget] = await db
      .select()
      .from(widgetsTable)
      .where(eq(widgetsTable.id, req.params.id))
      .limit(1);
    if (!widget) return res.status(404).json({ error: "Widget not found" });

    const [created] = await db
      .insert(widgetConfigsTable)
      .values({
        id: nanoid(),
        widgetId: req.params.id,
        config: defaultConfigForType(widget.type),
      })
      .returning();
    cfg = created;
  }

  return res.json(cfg.config);
});

// PUT /widgets/:id/config
router.put("/widgets/:id/config", async (req, res) => {
  const [existing] = await db
    .select()
    .from(widgetConfigsTable)
    .where(eq(widgetConfigsTable.widgetId, req.params.id))
    .limit(1);

  if (!existing) {
    const [widget] = await db
      .select()
      .from(widgetsTable)
      .where(eq(widgetsTable.id, req.params.id))
      .limit(1);
    if (!widget) return res.status(404).json({ error: "Widget not found" });

    const [created] = await db
      .insert(widgetConfigsTable)
      .values({ id: nanoid(), widgetId: req.params.id, config: req.body })
      .returning();
    return res.json(created.config);
  }

  const [updated] = await db
    .update(widgetConfigsTable)
    .set({ config: req.body, updatedAt: new Date() })
    .where(eq(widgetConfigsTable.widgetId, req.params.id))
    .returning();

  return res.json(updated.config);
});

// GET /widgets/:id/account
router.get("/widgets/:id/account", async (req, res) => {
  const [acct] = await db
    .select()
    .from(instagramAccountsTable)
    .where(eq(instagramAccountsTable.widgetId, req.params.id))
    .limit(1);

  if (!acct) return res.status(404).json({ error: "No account connected" });

  return res.json({
    username: acct.username,
    displayName: acct.displayName ?? null,
    profilePicUrl: acct.profilePicUrl ?? null,
    followerCount: acct.followerCount ?? null,
    followingCount: acct.followingCount ?? null,
    postCount: acct.postCount ?? null,
  });
});

export function defaultConfigForType(type: WidgetType) {
  return type === "google_reviews" ? defaultGoogleConfig() : defaultInstagramConfig();
}

function defaultInstagramConfig() {
  return {
    filters: { showTerms: [], hideTerms: [], maxPosts: 0 },
    sorting: "date",
    layout: {
      type: "grid",
      columnsMode: "auto",
      columns: 3,
      rows: 2,
      gap: "4px",
      width: "100%",
      mobileBreakpoints: [],
      sliderSettings: { autoplay: false, autoplayInterval: 3000, loop: true, arrows: true },
      feedTitle: "",
    },
    post: {
      style: 1,
      aspectRatio: "1:1",
      elements: {
        user: true,
        date: true,
        instagramLink: true,
        likesCount: false,
        commentsCount: false,
        share: false,
        text: true,
      },
      clickAction: "popup",
      callToAction: { enabled: false, label: "Shop Now", url: "" },
    },
    popup: {
      elements: {
        user: true,
        followButton: true,
        instagramLink: true,
        likesCount: true,
        share: true,
        text: true,
        comments: false,
        date: true,
      },
    },
    style: {
      colorScheme: "Default",
      postStyle: { bgColor: "#ffffff", textColor: "#000000", linksColor: "#3d5af1" },
      loadMoreButton: { bgColor: "#3d5af1", textColor: "#ffffff" },
      popup: { bgColor: "#ffffff", textColor: "#000000" },
      customCss: "",
    },
    settings: { language: "en", customJs: "" },
  };
}

// Google config is namespaced under `google` so its layout/filters/style/etc.
// never collide with the Instagram config that lives at the top level. A given
// widget row only ever holds one shape, but this keeps a single WidgetConfig
// type unambiguous for the admin and the embed bundle.
function defaultGoogleConfig() {
  return {
    google: {
      layout: {
        type: "grid", // grid | list | carousel | badge
        columns: 3,
        gap: "16px",
        width: "100%",
        maxReviews: 6,
        sliderSettings: { autoplay: false, autoplayInterval: 4000, loop: true, arrows: true },
      },
      header: {
        show: true,
        showOverallRating: true,
        showReviewCount: true,
        showWriteReview: true,
        showViewOnGoogle: true,
        title: "",
      },
      card: {
        elements: {
          authorPhoto: true,
          authorName: true,
          stars: true,
          date: true,
          reviewText: true,
          googleLogo: true,
        },
        textMaxLength: 240,
        border: true,
      },
      filters: { minRating: 0 },
      sorting: "relevant", // relevant | newest | highest | lowest
      style: {
        colorScheme: "light", // light | dark
        bgColor: "#ffffff",
        textColor: "#1a1a1a",
        accentColor: "#4285F4",
        starColor: "#fbbc04",
        customCss: "",
      },
      settings: { language: "en" },
    },
  };
}

export default router;

import { Router } from "express";
import { db } from "@workspace/db";
import {
  widgetsTable,
  widgetConfigsTable,
  instagramAccountsTable,
  sourcesTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

const router = Router();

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
      .then((rows) =>
        Object.fromEntries(rows.map((r) => [r.widgetId, r]))
      );

    const result = widgets.map((w) => {
      const acct = accountMap[w.id];
      return {
        id: w.id,
        name: w.name,
        createdAt: w.createdAt.toISOString(),
        accountConnected: !!acct,
        accountUsername: acct?.username ?? null,
        accountProfilePic: acct?.profilePicUrl ?? null,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to list widgets" });
  }
});

// POST /widgets - create
router.post("/widgets", async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "name is required" });
  }

  const id = nanoid();
  try {
    const [widget] = await db
      .insert(widgetsTable)
      .values({ id, name: name.trim() })
      .returning();

    // create default config
    await db
      .insert(widgetConfigsTable)
      .values({
        id: nanoid(),
        widgetId: id,
        config: defaultConfig(),
      })
      .onConflictDoNothing();

    res.status(201).json({
      id: widget.id,
      name: widget.name,
      createdAt: widget.createdAt.toISOString(),
      accountConnected: false,
      accountUsername: null,
      accountProfilePic: null,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create widget" });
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

  const [acct] = await db
    .select()
    .from(instagramAccountsTable)
    .where(eq(instagramAccountsTable.widgetId, widget.id))
    .limit(1);

  res.json({
    id: widget.id,
    name: widget.name,
    createdAt: widget.createdAt.toISOString(),
    accountConnected: !!acct,
    accountUsername: acct?.username ?? null,
    accountProfilePic: acct?.profilePicUrl ?? null,
  });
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

  const [acct] = await db
    .select()
    .from(instagramAccountsTable)
    .where(eq(instagramAccountsTable.widgetId, widget.id))
    .limit(1);

  res.json({
    id: widget.id,
    name: widget.name,
    createdAt: widget.createdAt.toISOString(),
    accountConnected: !!acct,
    accountUsername: acct?.username ?? null,
    accountProfilePic: acct?.profilePicUrl ?? null,
  });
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
      .values({ id: nanoid(), widgetId: req.params.id, config: defaultConfig() })
      .returning();
    cfg = created;
  }

  res.json(cfg.config);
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

  res.json(updated.config);
});

// GET /widgets/:id/account
router.get("/widgets/:id/account", async (req, res) => {
  const [acct] = await db
    .select()
    .from(instagramAccountsTable)
    .where(eq(instagramAccountsTable.widgetId, req.params.id))
    .limit(1);

  if (!acct) return res.status(404).json({ error: "No account connected" });

  res.json({
    username: acct.username,
    displayName: acct.displayName ?? null,
    profilePicUrl: acct.profilePicUrl ?? null,
    followerCount: acct.followerCount ?? null,
    followingCount: acct.followingCount ?? null,
    postCount: acct.postCount ?? null,
  });
});

function defaultConfig() {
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

export default router;

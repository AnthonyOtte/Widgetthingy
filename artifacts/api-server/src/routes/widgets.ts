import { Router } from "express";
import { db } from "@workspace/db";
import {
  widgetsTable,
  widgetConfigsTable,
  instagramAccountsTable,
  instagramScrapeStateTable,
  sourcesTable,
  googlePlacesTable,
  linkedinCompanyTable,
  tiktokAccountTable,
  type WidgetType,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

const router = Router();

const WIDGET_TYPES = ["instagram", "google_reviews", "linkedin", "tiktok"] as const;

type WidgetRow = typeof widgetsTable.$inferSelect;
type AcctRow = typeof instagramAccountsTable.$inferSelect;
type ScrapeRow = typeof instagramScrapeStateTable.$inferSelect;
type PlaceRow = typeof googlePlacesTable.$inferSelect;
type LinkedinRow = typeof linkedinCompanyTable.$inferSelect;
type TiktokRow = typeof tiktokAccountTable.$inferSelect;

// Instagram connection can come from EITHER an OAuth account or a username
// scrape source. `scrape` carries cached header data (may be empty on a
// widget's first load); `scrapeUsername` is the primary account source value,
// used so the card reads as connected before the first scrape completes.
type InstagramConn = {
  acct?: AcctRow | null;
  scrape?: ScrapeRow | null;
  scrapeUsername?: string | null;
};

// TikTok connection: cached account meta (may be empty before the first scrape)
// plus the primary profile-source handle, so the card reads as connected as soon
// as a source is added — before the background scrape lands.
type TiktokConn = {
  account?: TiktokRow | null;
  sourceHandle?: string | null;
};

// A single response shape for every widget, carrying the discriminating `type`
// plus connection summaries for whichever source applies. The admin branches on
// `type` to decide which fields are meaningful.
function widgetResponse(
  widget: WidgetRow,
  ig?: InstagramConn | null,
  place?: PlaceRow | null,
  linkedin?: LinkedinRow | null,
  tiktok?: TiktokConn | null
) {
  const acct = ig?.acct ?? null;
  const scrape = ig?.scrape ?? null;
  const scrapeUsername = ig?.scrapeUsername ?? null;
  const scrapeConnected = !!scrape || !!scrapeUsername;
  const ttAccount = tiktok?.account ?? null;
  const ttSourceHandle = tiktok?.sourceHandle ?? null;
  const tiktokConnected = !!ttAccount || !!ttSourceHandle;
  return {
    id: widget.id,
    name: widget.name,
    type: widget.type,
    createdAt: widget.createdAt.toISOString(),
    accountConnected: !!acct || scrapeConnected,
    accountUsername: acct?.username ?? scrape?.username ?? scrapeUsername ?? null,
    accountProfilePic: acct?.profilePicUrl ?? scrape?.profilePicUrl ?? null,
    placeConnected: !!place,
    placeName: place?.name ?? null,
    placeRating: place?.rating ?? null,
    placeReviewCount: place?.userRatingsTotal ?? null,
    linkedinConnected: !!linkedin,
    linkedinName: linkedin?.name ?? null,
    linkedinFollowerCount: linkedin?.followerCount ?? null,
    linkedinLogoUrl: linkedin?.logoUrl ?? null,
    tiktokConnected,
    tiktokUsername: ttAccount?.handle ?? ttSourceHandle ?? null,
    tiktokName: ttAccount?.displayName ?? null,
    tiktokFollowerCount: ttAccount?.followerCount ?? null,
    tiktokAvatarUrl: ttAccount?.avatarUrl ?? null,
  };
}

// Load the Instagram connection for a single widget: OAuth account (if any),
// cached scrape header data, and the primary account-type source value.
async function loadInstagramConn(widgetId: string): Promise<InstagramConn> {
  const [acct, scrape, sources] = await Promise.all([
    db
      .select()
      .from(instagramAccountsTable)
      .where(eq(instagramAccountsTable.widgetId, widgetId))
      .limit(1)
      .then((r) => r[0] ?? null),
    db
      .select()
      .from(instagramScrapeStateTable)
      .where(eq(instagramScrapeStateTable.widgetId, widgetId))
      .limit(1)
      .then((r) => r[0] ?? null),
    db
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, widgetId))
      .orderBy(sourcesTable.position),
  ]);
  const scrapeUsername = sources.find((s) => s.type === "account")?.value ?? null;
  return { acct, scrape, scrapeUsername };
}

// Load the TikTok connection for a single widget: cached account meta plus the
// primary profile-source handle.
async function loadTiktokConn(widgetId: string): Promise<TiktokConn> {
  const [account, sources] = await Promise.all([
    db
      .select()
      .from(tiktokAccountTable)
      .where(eq(tiktokAccountTable.widgetId, widgetId))
      .limit(1)
      .then((r) => r[0] ?? null),
    db
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.widgetId, widgetId))
      .orderBy(sourcesTable.position),
  ]);
  const sourceHandle = sources.find((s) => s.type === "profile")?.value ?? null;
  return { account, sourceHandle };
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

    const linkedinMap = await db
      .select()
      .from(linkedinCompanyTable)
      .then((rows) => Object.fromEntries(rows.map((r) => [r.widgetId, r])));

    const tiktokMap = await db
      .select()
      .from(tiktokAccountTable)
      .then((rows) => Object.fromEntries(rows.map((r) => [r.widgetId, r])));

    const scrapeMap = await db
      .select()
      .from(instagramScrapeStateTable)
      .then((rows) => Object.fromEntries(rows.map((r) => [r.widgetId, r])));

    // Primary account-type source per widget (lowest position wins), used to
    // show a scrape-based widget as connected before its first scrape lands.
    const accountSourceMap = await db
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.type, "account"))
      .orderBy(sourcesTable.position)
      .then((rows) => {
        const map: Record<string, string> = {};
        for (const r of rows) if (!(r.widgetId in map)) map[r.widgetId] = r.value;
        return map;
      });

    // Primary profile-type source per widget, used to show a TikTok widget as
    // connected before its first scrape lands.
    const tiktokSourceMap = await db
      .select()
      .from(sourcesTable)
      .where(eq(sourcesTable.type, "profile"))
      .orderBy(sourcesTable.position)
      .then((rows) => {
        const map: Record<string, string> = {};
        for (const r of rows) if (!(r.widgetId in map)) map[r.widgetId] = r.value;
        return map;
      });

    res.json(
      widgets.map((w) =>
        widgetResponse(
          w,
          {
            acct: accountMap[w.id],
            scrape: scrapeMap[w.id],
            scrapeUsername: accountSourceMap[w.id] ?? null,
          },
          placeMap[w.id],
          linkedinMap[w.id],
          {
            account: tiktokMap[w.id] ?? null,
            sourceHandle: tiktokSourceMap[w.id] ?? null,
          }
        )
      )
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

  const [ig, place, linkedin, tiktok] = await Promise.all([
    loadInstagramConn(widget.id),
    db
      .select()
      .from(googlePlacesTable)
      .where(eq(googlePlacesTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
    db
      .select()
      .from(linkedinCompanyTable)
      .where(eq(linkedinCompanyTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
    loadTiktokConn(widget.id),
  ]);

  return res.json(widgetResponse(widget, ig, place, linkedin, tiktok));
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

  const [ig, place, linkedin, tiktok] = await Promise.all([
    loadInstagramConn(widget.id),
    db
      .select()
      .from(googlePlacesTable)
      .where(eq(googlePlacesTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
    db
      .select()
      .from(linkedinCompanyTable)
      .where(eq(linkedinCompanyTable.widgetId, widget.id))
      .limit(1)
      .then((r) => r[0]),
    loadTiktokConn(widget.id),
  ]);

  return res.json(widgetResponse(widget, ig, place, linkedin, tiktok));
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
  if (type === "google_reviews") return defaultGoogleConfig();
  if (type === "linkedin") return defaultLinkedinConfig();
  if (type === "tiktok") return defaultTiktokConfig();
  return defaultInstagramConfig();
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
      sliderSettings: { autoplay: false, autoplayInterval: 3000, loop: true, arrows: true, arrowStyle: "solid", arrowShape: "chevron", arrowPosition: "inside", arrowOpacity: 100 },
      feedTitle: "",
    },
    header: {
      show: true,
      showAvatar: true,
      showName: true,
      showUsername: true,
      showPostCount: true,
      showFollowerCount: true,
      showFollowingCount: false,
      showFollowButton: true,
      title: "",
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
      loadMoreButton: { bgColor: "#3d5af1", textColor: "#ffffff", enabled: true },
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

// LinkedIn config is namespaced under `linkedin` (same reasoning as `google`):
// its layout/header/post/style never collide with the Instagram config that
// lives at the top level, keeping a single WidgetConfig type unambiguous.
function defaultLinkedinConfig() {
  return {
    linkedin: {
      layout: {
        type: "grid", // grid | list | carousel | masonry
        columns: 3,
        gap: "16px",
        width: "100%",
        maxPosts: 9,
        sliderSettings: { autoplay: false, autoplayInterval: 4000, loop: true, arrows: true },
      },
      header: {
        show: true,
        showLogo: true,
        showName: true,
        showTagline: true,
        showFollowers: true,
        showFollowButton: true,
        title: "",
      },
      post: {
        elements: {
          authorAvatar: true,
          authorName: true,
          date: true,
          text: true,
          media: true,
          likes: true,
          comments: true,
          reposts: true,
          linkedinLogo: true,
        },
        textMaxLength: 280,
        clickAction: "linkedin", // linkedin | none
      },
      style: {
        colorScheme: "light", // light | dark
        bgColor: "#ffffff",
        textColor: "#1a1a1a",
        accentColor: "#0a66c2", // LinkedIn brand blue
        borderColor: "#e0e0e0",
        customCss: "",
      },
      settings: { showBranding: true },
    },
  };
}

// TikTok config is namespaced under `tiktok` (same reasoning as `google` and
// `linkedin`): its layout/header/post/style never collide with the Instagram
// config at the top level, keeping a single WidgetConfig type unambiguous.
function defaultTiktokConfig() {
  return {
    tiktok: {
      layout: {
        type: "grid", // grid | list | carousel | masonry
        columns: 3,
        gap: "12px",
        width: "100%",
        maxPosts: 9,
        sliderSettings: { autoplay: false, autoplayInterval: 4000, loop: true, arrows: true },
      },
      header: {
        show: true,
        showAvatar: true,
        showName: true,
        showHandle: true,
        showFollowers: true,
        showFollowButton: true,
        title: "",
      },
      post: {
        elements: {
          cover: true,
          caption: true,
          author: true,
          date: true,
          views: true,
          likes: true,
          comments: true,
          tiktokLogo: true,
        },
        aspectRatio: "9:16", // 9:16 | 1:1
        captionMaxLength: 120,
        clickAction: "tiktok", // tiktok | none
      },
      style: {
        colorScheme: "light", // light | dark
        bgColor: "#ffffff",
        textColor: "#161823",
        accentColor: "#fe2c55", // TikTok brand red
        borderColor: "#e0e0e0",
        customCss: "",
      },
      settings: { showBranding: true },
    },
  };
}

export default router;

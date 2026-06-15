import { Router } from "express";
import { db } from "@workspace/db";
import {
  linkedinCompanyTable,
  linkedinPostsTable,
  widgetsTable,
} from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  fetchCompanyPosts,
  isLinkedinConfigured,
  isValidLinkedinUrl,
  normalizeLinkedinUrl,
  type LinkedinDetails,
} from "../lib/linkedin";

const router = Router();

type CompanyRow = typeof linkedinCompanyTable.$inferSelect;
type PostRow = typeof linkedinPostsTable.$inferSelect;

function companySummary(c: CompanyRow) {
  return {
    profileUrl: c.profileUrl,
    name: c.name,
    tagline: c.tagline ?? null,
    logoUrl: c.logoUrl ?? null,
    followerCount: c.followerCount ?? null,
    profileLink: c.profileLink ?? c.profileUrl,
  };
}

function postOut(p: PostRow) {
  return {
    id: p.id,
    text: p.text ?? null,
    postUrl: p.postUrl ?? null,
    imageUrl: p.imageUrl ?? null,
    videoUrl: p.videoUrl ?? null,
    authorName: p.authorName ?? null,
    authorAvatarUrl: p.authorAvatarUrl ?? null,
    likeCount: p.likeCount ?? null,
    commentCount: p.commentCount ?? null,
    repostCount: p.repostCount ?? null,
    relativeTime: p.relativeTime ?? null,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
  };
}

// Replace the cached post set for a widget with a fresh pull. Done in a single
// transaction so the delete + re-insert is atomic: a failure mid-insert (or a
// concurrent refresh) can never leave the cache half-populated or duplicated.
async function persistPosts(widgetId: string, posts: LinkedinDetails["posts"]) {
  await db.transaction(async (tx) => {
    await tx.delete(linkedinPostsTable).where(eq(linkedinPostsTable.widgetId, widgetId));
    let pos = 0;
    for (const p of posts) {
      await tx.insert(linkedinPostsTable).values({
        id: nanoid(),
        widgetId,
        postKey: p.postKey,
        text: p.text,
        postUrl: p.postUrl,
        imageUrl: p.imageUrl,
        videoUrl: p.videoUrl,
        authorName: p.authorName,
        authorAvatarUrl: p.authorAvatarUrl,
        likeCount: p.likeCount,
        commentCount: p.commentCount,
        repostCount: p.repostCount,
        relativeTime: p.relativeTime,
        publishedAt: p.publishedAt ? new Date(p.publishedAt) : null,
        position: pos++,
      });
    }
  });
}

async function applyDetails(companyRowId: string, widgetId: string, d: LinkedinDetails) {
  await db
    .update(linkedinCompanyTable)
    .set({
      name: d.company.name,
      tagline: d.company.tagline,
      logoUrl: d.company.logoUrl,
      followerCount: d.company.followerCount,
      profileLink: d.company.profileLink,
      updatedAt: new Date(),
    })
    .where(eq(linkedinCompanyTable.id, companyRowId));
  await persistPosts(widgetId, d.posts);
}

// In-memory guard so a burst of public feed reads can't kick off many concurrent
// Apify runs for the same widget. Cleared when the background refresh settles.
const refreshing = new Set<string>();

// Unlike Google (a sub-second Places call we can await on the read path), the
// Apify actor run can take tens of seconds. Awaiting it inside the public feed
// read would hang the embed, so a stale read triggers a *background* refresh and
// immediately serves the existing cache. The connect step populates the cache
// synchronously, so a connected widget always has posts to serve.
function refreshPostsIfNeeded(company: CompanyRow) {
  const staleThreshold = new Date(Date.now() - 60 * 60 * 1000);
  if (company.updatedAt > staleThreshold) return;
  if (refreshing.has(company.id)) return;
  refreshing.add(company.id);

  // Optimistically bump updatedAt so a failed run doesn't retry on every single
  // read; a success will overwrite it with the real time via applyDetails.
  void db
    .update(linkedinCompanyTable)
    .set({ updatedAt: new Date(Date.now() - 50 * 60 * 1000) })
    .where(eq(linkedinCompanyTable.id, company.id))
    .catch(() => {});

  void (async () => {
    try {
      const result = await fetchCompanyPosts(company.profileUrl);
      if (result.ok) await applyDetails(company.id, company.widgetId, result.value);
    } catch {
      // Leave the cached posts in place; they'll be retried on a later stale read.
    } finally {
      refreshing.delete(company.id);
    }
  })();
}

export type LinkedinPayload = {
  posts: ReturnType<typeof postOut>[];
  total: number;
  company: ReturnType<typeof companySummary> | null;
};

export async function buildLinkedinPayload(widgetId: string): Promise<LinkedinPayload> {
  const [company] = await db
    .select()
    .from(linkedinCompanyTable)
    .where(eq(linkedinCompanyTable.widgetId, widgetId))
    .limit(1);

  if (company) refreshPostsIfNeeded(company);

  const posts = await db
    .select()
    .from(linkedinPostsTable)
    .where(eq(linkedinPostsTable.widgetId, widgetId))
    .orderBy(asc(linkedinPostsTable.position));

  return {
    posts: posts.map(postOut),
    total: posts.length,
    company: company ? companySummary(company) : null,
  };
}

// PUT /widgets/:id/linkedin — connect a public company/profile URL and fetch its
// posts. This runs the Apify actor synchronously (an admin action), so the cache
// is populated before the call returns.
router.put("/widgets/:id/linkedin", async (req, res) => {
  const { profileUrl } = req.body ?? {};
  if (!profileUrl || typeof profileUrl !== "string" || !isValidLinkedinUrl(profileUrl)) {
    return res.status(400).json({ error: "a valid public LinkedIn URL is required" });
  }
  if (!isLinkedinConfigured()) {
    return res.status(503).json({ error: "Apify API token not configured" });
  }

  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  const url = normalizeLinkedinUrl(profileUrl);
  const result = await fetchCompanyPosts(url);
  if (!result.ok) {
    return res.status(502).json({ error: "Could not fetch LinkedIn posts" });
  }
  const d = result.value;

  const [existing] = await db
    .select()
    .from(linkedinCompanyTable)
    .where(eq(linkedinCompanyTable.widgetId, widget.id))
    .limit(1);

  let rowId: string;
  if (existing) {
    rowId = existing.id;
    await db
      .update(linkedinCompanyTable)
      .set({ profileUrl: url })
      .where(eq(linkedinCompanyTable.id, rowId));
    await applyDetails(rowId, widget.id, d);
  } else {
    rowId = nanoid();
    await db.insert(linkedinCompanyTable).values({
      id: rowId,
      widgetId: widget.id,
      profileUrl: url,
      name: d.company.name,
      tagline: d.company.tagline,
      logoUrl: d.company.logoUrl,
      followerCount: d.company.followerCount,
      profileLink: d.company.profileLink,
    });
    await persistPosts(widget.id, d.posts);
  }

  const [fresh] = await db
    .select()
    .from(linkedinCompanyTable)
    .where(eq(linkedinCompanyTable.id, rowId))
    .limit(1);

  return res.json(companySummary(fresh));
});

// GET /widgets/:id/linkedin — connected company summary.
router.get("/widgets/:id/linkedin", async (req, res) => {
  const [company] = await db
    .select()
    .from(linkedinCompanyTable)
    .where(eq(linkedinCompanyTable.widgetId, req.params.id))
    .limit(1);
  if (!company) return res.status(404).json({ error: "No LinkedIn profile connected" });
  return res.json(companySummary(company));
});

// DELETE /widgets/:id/linkedin — disconnect and clear cached posts.
router.delete("/widgets/:id/linkedin", async (req, res) => {
  await db.delete(linkedinPostsTable).where(eq(linkedinPostsTable.widgetId, req.params.id));
  await db.delete(linkedinCompanyTable).where(eq(linkedinCompanyTable.widgetId, req.params.id));
  return res.status(204).send();
});

// GET /widgets/:id/linkedin-posts — cached posts + company summary.
router.get("/widgets/:id/linkedin-posts", async (req, res) => {
  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, req.params.id))
    .limit(1);
  if (!widget) return res.status(404).json({ error: "Widget not found" });

  return res.json(await buildLinkedinPayload(widget.id));
});

export default router;

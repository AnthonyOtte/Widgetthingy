import { Router } from "express";
import { db } from "@workspace/db";
import { instagramAccountsTable, widgetsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

const router = Router();

const INSTAGRAM_APP_ID = process.env.INSTAGRAM_APP_ID ?? "";
const INSTAGRAM_APP_SECRET = process.env.INSTAGRAM_APP_SECRET ?? "";
const APP_BASE_URL = process.env.APP_BASE_URL ?? "";

function getRedirectUri() {
  return `${APP_BASE_URL}/api/auth/instagram/callback`;
}

// GET /auth/instagram/:widgetId - start OAuth
router.get("/auth/instagram/:widgetId", async (req, res) => {
  const { widgetId } = req.params;

  const [widget] = await db
    .select()
    .from(widgetsTable)
    .where(eq(widgetsTable.id, widgetId))
    .limit(1);

  if (!widget) return res.status(404).json({ error: "Widget not found" });

  if (!INSTAGRAM_APP_ID) {
    return res.status(500).json({ error: "INSTAGRAM_APP_ID not configured" });
  }

  const state = Buffer.from(JSON.stringify({ widgetId })).toString("base64url");

  const params = new URLSearchParams({
    client_id: INSTAGRAM_APP_ID,
    redirect_uri: getRedirectUri(),
    scope: "instagram_business_basic,instagram_business_manage_messages",
    response_type: "code",
    state,
  });

  res.redirect(`https://api.instagram.com/oauth/authorize?${params}`);
});

// GET /auth/instagram/callback
router.get("/auth/instagram/callback", async (req, res) => {
  const { code, state, error } = req.query as Record<string, string>;

  const adminUrl = APP_BASE_URL || "";

  if (error) {
    return res.redirect(`${adminUrl}/?auth=error&reason=${encodeURIComponent(error)}`);
  }

  if (!code || !state) {
    return res.redirect(`${adminUrl}/?auth=error&reason=missing_params`);
  }

  let widgetId: string;
  try {
    const decoded = JSON.parse(Buffer.from(state, "base64url").toString());
    widgetId = decoded.widgetId;
  } catch {
    return res.redirect(`${adminUrl}/?auth=error&reason=invalid_state`);
  }

  try {
    // Exchange code for short-lived token
    const tokenRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: INSTAGRAM_APP_ID,
        client_secret: INSTAGRAM_APP_SECRET,
        grant_type: "authorization_code",
        redirect_uri: getRedirectUri(),
        code,
      }),
    });

    if (!tokenRes.ok) {
      const body = await tokenRes.text();
      console.error("Token exchange failed:", body);
      return res.redirect(`${adminUrl}/widgets/${widgetId}?auth=error&reason=token_exchange`);
    }

    const tokenData = await tokenRes.json() as { access_token: string; user_id: number };
    const shortToken = tokenData.access_token;
    const userId = String(tokenData.user_id);

    // Exchange for long-lived token
    const longTokenRes = await fetch(
      `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${INSTAGRAM_APP_SECRET}&access_token=${shortToken}`
    );
    let accessToken = shortToken;
    let expiresAt: Date | undefined;

    if (longTokenRes.ok) {
      const longData = await longTokenRes.json() as { access_token: string; expires_in: number };
      accessToken = longData.access_token;
      expiresAt = new Date(Date.now() + longData.expires_in * 1000);
    }

    // Fetch user profile
    const profileRes = await fetch(
      `https://graph.instagram.com/me?fields=id,username,name,profile_picture_url,followers_count,follows_count,media_count&access_token=${accessToken}`
    );

    let username = userId;
    let displayName: string | null = null;
    let profilePicUrl: string | null = null;
    let followerCount: number | null = null;
    let followingCount: number | null = null;
    let postCount: number | null = null;

    if (profileRes.ok) {
      const profile = await profileRes.json() as {
        id: string;
        username?: string;
        name?: string;
        profile_picture_url?: string;
        followers_count?: number;
        follows_count?: number;
        media_count?: number;
      };
      username = profile.username ?? userId;
      displayName = profile.name ?? null;
      profilePicUrl = profile.profile_picture_url ?? null;
      followerCount = profile.followers_count ?? null;
      followingCount = profile.follows_count ?? null;
      postCount = profile.media_count ?? null;
    }

    // Upsert account
    const existing = await db
      .select()
      .from(instagramAccountsTable)
      .where(eq(instagramAccountsTable.widgetId, widgetId))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(instagramAccountsTable)
        .set({
          accessToken,
          tokenExpiresAt: expiresAt ?? null,
          userId,
          username,
          displayName,
          profilePicUrl,
          followerCount,
          followingCount,
          postCount,
          updatedAt: new Date(),
        })
        .where(eq(instagramAccountsTable.widgetId, widgetId));
    } else {
      await db.insert(instagramAccountsTable).values({
        id: nanoid(),
        widgetId,
        accessToken,
        tokenExpiresAt: expiresAt ?? null,
        userId,
        username,
        displayName,
        profilePicUrl,
        followerCount,
        followingCount,
        postCount,
      });
    }

    res.redirect(`${adminUrl}/widgets/${widgetId}?auth=success`);
  } catch (err) {
    console.error("Auth callback error:", err);
    res.redirect(`${adminUrl}/widgets/${widgetId}?auth=error&reason=server_error`);
  }
});

export default router;

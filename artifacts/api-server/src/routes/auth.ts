import { Router } from "express";
import { db } from "@workspace/db";
import { instagramAccountsTable, widgetsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { signPayload, verifyPayload } from "../lib/security";

const INSTAGRAM_APP_ID = process.env.INSTAGRAM_APP_ID ?? "";
const INSTAGRAM_APP_SECRET = process.env.INSTAGRAM_APP_SECRET ?? "";
const APP_BASE_URL = process.env.APP_BASE_URL ?? "";

// The OAuth state is a signed token, valid for a short window. Only the gated
// start route can mint one (it sits behind requireAdmin), so a valid state on
// the callback proves an authenticated admin initiated the flow — the callback
// itself stays public so it never depends on the cookie surviving the redirect
// back from Instagram.
const STATE_TTL_MS = 10 * 60 * 1000;

function getRedirectUri() {
  return `${APP_BASE_URL}/api/auth/instagram/callback`;
}

function getAppOrigin(): string {
  try {
    return APP_BASE_URL ? new URL(APP_BASE_URL).origin : "";
  } catch {
    return "";
  }
}

function renderAuthResult(
  res: import("express").Response,
  status: "success" | "error",
  reason?: string
) {
  // Sanitize reason to a safe charset so it can never break out of the HTML
  // or inline-script context (prevents reflected XSS from callback query params).
  const safeReason = reason ? reason.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) : "";
  const payload = JSON.stringify({
    type: "instagram-auth",
    status,
    reason: safeReason || null,
  });
  // targetOrigin: post only to our own app origin, never "*".
  const targetOrigin = JSON.stringify(getAppOrigin() || "/");
  const heading = status === "success" ? "Instagram connected" : "Connection failed";
  const message =
    status === "success"
      ? "You can close this window."
      : safeReason
        ? `Something went wrong: ${safeReason}`
        : "Something went wrong. Please try again.";
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${heading}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #fafafa; color: #222; }
  .card { text-align: center; padding: 32px; }
  h1 { font-size: 18px; margin: 0 0 8px; }
  p { font-size: 14px; color: #666; margin: 0; }
</style>
</head>
<body>
<div class="card">
  <h1>${heading}</h1>
  <p>${message}</p>
</div>
<script>
  (function () {
    var payload = ${payload};
    var targetOrigin = ${targetOrigin};
    try { if (window.opener) { window.opener.postMessage(payload, targetOrigin); } } catch (e) {}
    setTimeout(function () { window.close(); }, 800);
  })();
</script>
</body>
</html>`;
  res.set("Content-Type", "text/html").send(html);
}

// --- Public callback router ---------------------------------------------
// Protected by the signed `state`, not the session cookie (see note above), so
// it is mounted before requireAdmin.
export const oauthCallbackRouter = Router();

oauthCallbackRouter.get("/auth/instagram/callback", async (req, res) => {
  const { code, state, error } = req.query as Record<string, string>;

  if (error) {
    return renderAuthResult(res, "error", error);
  }

  if (!code || !state) {
    return renderAuthResult(res, "error", "missing_params");
  }

  // Verify the signed state: rejects tampered/forged states and anything older
  // than the TTL.
  const decoded = verifyPayload<{ widgetId?: string; iat?: number }>(state);
  if (!decoded || typeof decoded.widgetId !== "string" || !decoded.widgetId) {
    return renderAuthResult(res, "error", "invalid_state");
  }
  if (typeof decoded.iat !== "number" || Date.now() - decoded.iat > STATE_TTL_MS) {
    return renderAuthResult(res, "error", "expired_state");
  }
  const widgetId = decoded.widgetId;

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
      return renderAuthResult(res, "error", "token_exchange");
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

    renderAuthResult(res, "success");
  } catch (err) {
    console.error("Auth callback error:", err);
    renderAuthResult(res, "error", "server_error");
  }
});

// --- Gated start router --------------------------------------------------
// requireAdmin is applied where this is mounted (see ./routes/index.ts), so
// only an authenticated admin can begin the flow and mint a signed state.
export const oauthStartRouter = Router();

oauthStartRouter.get("/auth/instagram/:widgetId", async (req, res) => {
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

  const state = signPayload({ widgetId, n: nanoid(), iat: Date.now() });

  const params = new URLSearchParams({
    client_id: INSTAGRAM_APP_ID,
    redirect_uri: getRedirectUri(),
    scope: "instagram_business_basic,instagram_business_manage_messages",
    response_type: "code",
    state,
  });

  return res.redirect(`https://api.instagram.com/oauth/authorize?${params}`);
});

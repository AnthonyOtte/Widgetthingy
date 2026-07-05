import crypto from "node:crypto";
import type { Request, Response } from "express";

// The admin password and the session-signing secret are the two pillars of the
// whole auth scheme. They are read once at module load; `assertSecurityConfig`
// is called at startup so the server refuses to boot if either is missing
// (better to fail loudly than to run an admin API with no protection).
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "";
const SESSION_SECRET = process.env.SESSION_SECRET ?? "";

export function assertSecurityConfig(): void {
  const missing: string[] = [];
  if (!ADMIN_PASSWORD) missing.push("ADMIN_PASSWORD");
  if (!SESSION_SECRET) missing.push("SESSION_SECRET");
  if (missing.length > 0) {
    throw new Error(
      `Refusing to start: missing required secret(s): ${missing.join(", ")}. ` +
        "Set them so the admin API is never left unauthenticated.",
    );
  }
}

// --- Generic signed payloads --------------------------------------------
// Token format: `<base64url(json)>.<hmac>`. The HMAC over the encoded body makes
// the payload tamper-evident, so we can carry trusted state (sessions, OAuth
// state) in the client without a server-side store.

function hmac(data: string): string {
  return crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
}

export function signPayload(obj: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${body}.${hmac(body)}`;
}

export function verifyPayload<T = Record<string, unknown>>(
  token: string | undefined | null,
): T | null {
  if (!token || typeof token !== "string") return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = hmac(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  // Length check first: timingSafeEqual throws on mismatched lengths.
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

// --- Admin session cookie ------------------------------------------------

export const SESSION_COOKIE = "wt_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

type SessionPayload = { role: "admin"; iat: number; exp: number };

function createSessionToken(): string {
  const now = Date.now();
  return signPayload({ role: "admin", iat: now, exp: now + SESSION_TTL_MS });
}

export function isValidSession(token: string | undefined | null): boolean {
  const p = verifyPayload<SessionPayload>(token);
  if (!p || p.role !== "admin") return false;
  if (typeof p.exp !== "number" || Date.now() >= p.exp) return false;
  return true;
}

// Mark the cookie Secure whenever the app is actually served over HTTPS (the
// Replit dev domain is HTTPS even though NODE_ENV is "development"), so the
// admin session is never transmitted in clear text. Plain-HTTP localhost is the
// only case left non-Secure, so local curl/testing still works.
// SameSite=Lax keeps the cookie off cross-site sub-requests (CSRF) while still
// riding top-level navigations such as the OAuth popup.
function isHttpsDeployment(): boolean {
  if (process.env.NODE_ENV === "production") return true;
  try {
    const u = new URL(process.env.APP_BASE_URL ?? "");
    return u.protocol === "https:" && u.hostname !== "localhost";
  } catch {
    return false;
  }
}

// Whether THIS request arrived over HTTPS. Behind the Replit edge (and any
// Cloudflare/proxy in front of it) the app process sees plain HTTP, so we trust
// the X-Forwarded-Proto header the proxy sets. More reliable than env-based
// detection: in a deployment NODE_ENV isn't guaranteed to be "production" and
// APP_BASE_URL may be absent from the runtime, which would leave the cookie
// non-Secure and get it silently stripped by the edge proxy.
function isHttpsRequest(req: Request): boolean {
  const xfProto = String(req.headers["x-forwarded-proto"] ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (xfProto) return xfProto === "https";
  return req.protocol === "https" || (req as unknown as { secure?: boolean }).secure === true;
}

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    // Secure when the request is HTTPS OR the deployment is known-HTTPS; only
    // plain-HTTP localhost dev stays non-Secure so local curl still works.
    secure: isHttpsRequest(req) || isHttpsDeployment(),
    sameSite: "lax" as const,
    path: "/",
  };
}

export function setSessionCookie(req: Request, res: Response): void {
  res.cookie(SESSION_COOKIE, createSessionToken(), {
    ...cookieOptions(req),
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  // clearCookie must be given the same attributes used to set it.
  res.clearCookie(SESSION_COOKIE, cookieOptions(req));
}

// --- Password check ------------------------------------------------------

export function verifyAdminPassword(input: unknown): boolean {
  if (typeof input !== "string" || input.length === 0) return false;
  // Hash both sides to a fixed 32-byte digest before comparing so the compare
  // is constant-time and never leaks the password length.
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(ADMIN_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

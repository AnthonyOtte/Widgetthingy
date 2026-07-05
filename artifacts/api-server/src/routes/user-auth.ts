// End-user auth (multi-tenant): password register/login/logout plus
// passwordless magic sign-in links. This is DISTINCT from the admin
// session system in ../lib/security.ts — it uses auth-kit's own
// DB-backed session cookie ("session_token"), so the two never collide.
//
// All routes here are mounted in the PUBLIC section of the router (before
// requireAdmin): they establish sessions rather than requiring one. The
// router-level CORS + CSRF-origin guard in ./index.ts still apply.
//
// NOTE ON TYPES: auth-kit is compiled against express@4's Request/Response
// while this server runs express@5. The two are structurally compatible
// for the cookie/header access auth-kit performs, so we cast `req`/`res`
// to `any` at auth-kit call sites — a library-boundary concern only.
import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import {
  getUserByEmail,
  getUserById,
  createUser,
  hashPassword,
  verifyPassword,
  createSession,
  deleteSession,
  deleteAllUserSessions,
  validateSession,
  getSessionToken,
  createMagicLoginToken,
  consumeMagicLoginToken,
  createPasswordResetToken,
  updateUserPassword,
  checkPasswordStrength,
  updateUserLastLogin,
  isUserLocked,
  recordFailedLogin,
  clearFailedLogins,
  writeAuditLog,
  getRequestIp,
  getRequestUserAgent,
} from "@anthonyotte/auth-kit/server";
import type { UserDb } from "@workspace/db";
import { db, users, passwordResetTokens } from "@workspace/db";
import { and, eq, gt, isNull } from "drizzle-orm";
import { sendMagicLinkEmail, sendPasswordResetEmail, appOrigin } from "../lib/authkit";

const router = Router();

// --- Session cookie (HTTPS-aware) ----------------------------------------
// auth-kit's own setSessionCookie keys `secure` off NODE_ENV, which is wrong
// on Replit: the production edge proxy STRIPS non-Secure Set-Cookie headers,
// and Replit dev serves over HTTPS while NODE_ENV=development. That left the
// "session_token" cookie non-Secure and silently dropped in production (login
// appeared to "just reload" — the session never persisted). We set the cookie
// ourselves, mirroring the working admin cookie in ../lib/security.ts: Secure
// whenever the app is served over HTTPS, SameSite=Lax, same "session_token"
// name that auth-kit's getSessionToken/validateSession read back.
const SESSION_COOKIE = "session_token";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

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
// Cloudflare/proxy in front of it) the app process itself sees plain HTTP, so
// we trust the X-Forwarded-Proto header the proxy sets. This is far more
// reliable than env-based detection: in a deployment NODE_ENV is not guaranteed
// to be "production" and APP_BASE_URL may not be present in the runtime — which
// left the cookie non-Secure and silently stripped by the edge proxy (login
// returned 200 but /me was 401 because the session cookie never persisted).
function isHttpsRequest(req: Request): boolean {
  const xfProto = String(req.headers["x-forwarded-proto"] ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (xfProto) return xfProto === "https";
  return req.protocol === "https" || (req as unknown as { secure?: boolean }).secure === true;
}

function sessionCookieOptions(req: Request) {
  return {
    httpOnly: true,
    // Secure when the request is HTTPS OR the deployment is known-HTTPS. The only
    // non-Secure case left is plain-HTTP localhost dev, so local curl still works.
    secure: isHttpsRequest(req) || isHttpsDeployment(),
    sameSite: "lax" as const,
    path: "/",
  };
}

function setUserSession(req: Request, res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions(req), maxAge: SESSION_TTL_MS });
}

function clearUserSession(req: Request, res: Response): void {
  // clearCookie must receive the same attributes used to set the cookie.
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions(req));
}

// Atomically consume a password-reset token: a single conditional UPDATE that
// only succeeds if the token is unused AND unexpired, returning the owning
// userId. This closes the double-use race left by the library's separate
// validate() + markUsed() calls — concurrent requests with the same token can
// no longer both pass, since exactly one UPDATE will match the unused row.
// auth-kit hashes reset tokens as sha256 hex (see createPasswordResetToken).
async function consumePasswordResetToken(token: string): Promise<string | null> {
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const rows = await db
    .update(passwordResetTokens as any)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: passwordResetTokens.userId });
  return rows[0]?.userId ?? null;
}

// --- Rate limiting (in-memory) -------------------------------------------
// Mirrors the admin-auth limiter: behind the Replit proxy req.ip is often
// the proxy address, so this acts as a coarse global cap per action — enough
// to blunt credential stuffing / link-request spam without extra infra.
const WINDOW_MS = 15 * 60 * 1000;
const limits = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, max: number): boolean {
  const now = Date.now();
  const rec = limits.get(key);
  if (!rec || now >= rec.resetAt) {
    limits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  rec.count += 1;
  return rec.count > max;
}

function publicUser(u: { id: string; email: string; role: "admin" | "user" }) {
  return { id: u.id, email: u.email, role: u.role };
}

// Emails eligible for the elevated "admin" (super-admin) role. Promotion is
// applied ONLY after proven email ownership (the magic-link verify flow),
// never at registration/password login. Configured exclusively via the
// SUPER_ADMIN_EMAILS env var (comma-separated). When unset, NO account is ever
// auto-promoted — there is deliberately no hardcoded privileged email fallback,
// so a missing/misconfigured env can never create an implicit admin allowlist.
// Bootstrap: set SUPER_ADMIN_EMAILS, register (as "user"), then sign in via a
// magic link to become admin.
const SUPER_ADMIN_EMAILS = new Set(
  (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

// Self-healing role reconciliation: if an already-registered account belongs
// to a super-admin email but isn't yet "admin", promote it on next sign-in.
// This corrects accounts created before the allowlist existed (and works in
// environments where direct DB writes aren't available, e.g. production).
async function promoteIfSuperAdmin<T extends { id: string; email: string; role: "admin" | "user" }>(
  user: T,
): Promise<T> {
  if (user.role === "admin" || !SUPER_ADMIN_EMAILS.has(user.email.toLowerCase())) {
    return user;
  }
  await db.update(users as any).set({ role: "admin" }).where(eq(users.id, user.id));
  return { ...user, role: "admin" };
}

// Lightweight input validation (avoids a zod dependency in this service).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseEmail(body: unknown): { email: string } | { error: string } {
  const raw = (body as { email?: unknown })?.email;
  const email = typeof raw === "string" ? raw.trim() : "";
  if (!email || email.length > 255 || !EMAIL_RE.test(email)) {
    return { error: "A valid email is required" };
  }
  return { email };
}

function parseCredentials(
  body: unknown,
): { email: string; password: string } | { error: string } {
  const emailResult = parseEmail(body);
  if ("error" in emailResult) return emailResult;
  const rawPw = (body as { password?: unknown })?.password;
  const password = typeof rawPw === "string" ? rawPw : "";
  if (!password) return { error: "Password is required" };
  return { email: emailResult.email, password };
}

// POST /register — create a user account + start a session.
router.post("/register", async (req: Request, res: Response) => {
  const ip = getRequestIp(req as any);
  if (rateLimited(`register:${ip}`, 10)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const creds = parseCredentials(req.body);
  if ("error" in creds) {
    return res.status(400).json({ error: creds.error });
  }
  const email = creds.email.toLowerCase();
  const { password } = creds;

  const strength = checkPasswordStrength(password, [email]);
  if (!strength.ok) {
    return res.status(400).json({ error: strength.feedback });
  }

  const existing = await getUserByEmail<UserDb>(email);
  if (existing) {
    await writeAuditLog({
      event: "register.duplicate",
      ip,
      userAgent: getRequestUserAgent(req as any),
      meta: { email },
    });
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = await hashPassword(password);
  // Always create as a plain "user". The elevated "admin" role is granted
  // ONLY after proven email ownership via the magic-link verify flow
  // (see promoteIfSuperAdmin in /magic-verify) — never from an unverified
  // registration, which would let anyone claim an allowlisted email.
  const user = await createUser<UserDb>(email, "user", passwordHash);
  const token = await createSession(user.id);
  setUserSession(req, res, token);
  await updateUserLastLogin(user.id);
  await writeAuditLog({
    userId: user.id,
    event: "user.registered",
    ip,
    userAgent: getRequestUserAgent(req as any),
  });
  return res.status(201).json({ user: publicUser(user) });
});

// POST /login — email + password → session.
router.post("/login", async (req: Request, res: Response) => {
  const ip = getRequestIp(req as any);
  if (rateLimited(`login:${ip}`, 10)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const creds = parseCredentials(req.body);
  if ("error" in creds) {
    return res.status(400).json({ error: creds.error });
  }
  const email = creds.email.toLowerCase();
  const { password } = creds;
  const ua = getRequestUserAgent(req as any);

  const user = await getUserByEmail<UserDb>(email);
  // Uniform error for unknown user / wrong password / no password set, to
  // avoid leaking which emails are registered.
  if (!user || !user.passwordHash) {
    await writeAuditLog({ event: "login.failure", ip, userAgent: ua, meta: { email } });
    return res.status(401).json({ error: "Invalid email or password." });
  }
  if (isUserLocked(user)) {
    await writeAuditLog({ userId: user.id, event: "login.locked", ip, userAgent: ua });
    return res.status(429).json({ error: "Account temporarily locked. Try again later." });
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    await recordFailedLogin(user.id);
    await writeAuditLog({ userId: user.id, event: "login.failure", ip, userAgent: ua });
    return res.status(401).json({ error: "Invalid email or password." });
  }
  await clearFailedLogins(user.id);
  await updateUserLastLogin(user.id);
  const token = await createSession(user.id);
  setUserSession(req, res, token);
  await writeAuditLog({ userId: user.id, event: "login.success", ip, userAgent: ua });
  return res.json({ user: publicUser(user) });
});

// POST /logout — clear the session cookie + delete the session row.
router.post("/logout", async (req: Request, res: Response) => {
  const token = getSessionToken(req as any);
  if (token) {
    const user = await validateSession<UserDb>(token);
    await deleteSession(token);
    if (user) {
      await writeAuditLog({
        userId: user.id,
        event: "logout",
        ip: getRequestIp(req as any),
        userAgent: getRequestUserAgent(req as any),
      });
    }
  }
  clearUserSession(req, res);
  return res.json({ ok: true });
});

// GET /me — the currently signed-in user, or 401.
router.get("/me", async (req: Request, res: Response) => {
  const token = getSessionToken(req as any);
  if (!token) return res.status(401).json({ error: "Not authenticated" });
  const user = await validateSession<UserDb>(token);
  if (!user) {
    clearUserSession(req, res);
    return res.status(401).json({ error: "Not authenticated" });
  }
  return res.json({ user: publicUser(user) });
});

// POST /request-login-link — email a one-time magic sign-in link.
// Enumeration-safe: always responds 200 with a generic message regardless
// of whether the email is registered. Transport failures are logged
// server-side but not surfaced (to avoid leaking account existence).
router.post("/request-login-link", async (req: Request, res: Response) => {
  const ip = getRequestIp(req as any);
  if (rateLimited(`magic:${ip}`, 10)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const parsed = parseEmail(req.body);
  if ("error" in parsed) {
    return res.status(400).json({ error: parsed.error });
  }
  const email = parsed.email.toLowerCase();
  const generic = {
    ok: true,
    message: "If an account exists for that email, a sign-in link is on its way.",
  };

  const user = await getUserByEmail<UserDb>(email);
  if (!user) return res.json(generic);

  try {
    const token = await createMagicLoginToken(user.id);
    const link = `${appOrigin()}/api/auth/user/magic-verify?token=${encodeURIComponent(token)}`;
    await sendMagicLinkEmail(email, link);
    await writeAuditLog({
      userId: user.id,
      event: "login.magic_link_sent",
      ip,
      userAgent: getRequestUserAgent(req as any),
    });
  } catch (err) {
    req.log?.error({ err }, "failed to send magic login link");
  }
  return res.json(generic);
});

// GET /magic-verify — consume a magic token, start a session, redirect
// back into the app. Single-use + 15-min expiry are enforced by auth-kit.
router.get("/magic-verify", async (req: Request, res: Response) => {
  const origin = appOrigin();
  const token = typeof req.query.token === "string" ? req.query.token : "";
  if (!token) {
    return res.redirect(`${origin}/login?error=invalid_link`);
  }
  const userId = await consumeMagicLoginToken(token);
  if (!userId) {
    return res.redirect(`${origin}/login?error=invalid_link`);
  }
  const [row] = await db.select().from(users as any).where(eq(users.id, userId)).limit(1);
  if (row) await promoteIfSuperAdmin(row as { id: string; email: string; role: "admin" | "user" });
  const sessionToken = await createSession(userId);
  setUserSession(req, res, sessionToken);
  await updateUserLastLogin(userId);
  await writeAuditLog({
    userId,
    event: "login.success",
    ip: getRequestIp(req as any),
    userAgent: getRequestUserAgent(req as any),
    meta: { method: "magic_link" },
  });
  return res.redirect(`${origin}/account`);
});

// POST /request-password-reset — email a one-time password-reset link.
// Enumeration-safe: always responds 200 with a generic message regardless of
// whether the email is registered (or has a password set). Transport failures
// are logged server-side but never surfaced.
router.post("/request-password-reset", async (req: Request, res: Response) => {
  const ip = getRequestIp(req as any);
  if (rateLimited(`pwreset:${ip}`, 10)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const parsed = parseEmail(req.body);
  if ("error" in parsed) {
    return res.status(400).json({ error: parsed.error });
  }
  const email = parsed.email.toLowerCase();
  const generic = {
    ok: true,
    message: "If an account exists for that email, a password-reset link is on its way.",
  };

  const user = await getUserByEmail<UserDb>(email);
  if (!user) return res.json(generic);

  try {
    const token = await createPasswordResetToken(user.id);
    const link = `${appOrigin()}/reset-password?token=${encodeURIComponent(token)}`;
    await sendPasswordResetEmail(email, link);
    await writeAuditLog({
      userId: user.id,
      event: "password.reset_requested",
      ip,
      userAgent: getRequestUserAgent(req as any),
    });
  } catch (err) {
    req.log?.error({ err }, "failed to send password-reset link");
  }
  return res.json(generic);
});

// POST /reset-password — consume a reset token, set the new password, and
// start a fresh session (auto sign-in). The token is single-use + expiring,
// enforced by auth-kit. All existing sessions are revoked so a leaked/old
// session can't outlive the reset.
router.post("/reset-password", async (req: Request, res: Response) => {
  const ip = getRequestIp(req as any);
  if (rateLimited(`pwreset-confirm:${ip}`, 20)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const rawToken = (req.body as { token?: unknown })?.token;
  const token = typeof rawToken === "string" ? rawToken.trim() : "";
  const rawPw = (req.body as { password?: unknown })?.password;
  const password = typeof rawPw === "string" ? rawPw : "";
  if (!token) {
    return res.status(400).json({ error: "A reset token is required." });
  }
  if (!password) {
    return res.status(400).json({ error: "A new password is required." });
  }

  // Atomically consume the token first — this both validates it (unused +
  // unexpired) and marks it used in a single race-free step. Doing it up front
  // means a valid token is never left re-usable if a later step fails; the
  // trade-off (a weak-password attempt burns the token) is acceptable since
  // the user can simply request a new link.
  const userId = await consumePasswordResetToken(token);
  if (!userId) {
    return res.status(400).json({ error: "This reset link is invalid or has expired." });
  }
  const user = await getUserById<UserDb>(userId);
  if (!user) {
    return res.status(400).json({ error: "This reset link is invalid or has expired." });
  }

  const strength = checkPasswordStrength(password, [user.email]);
  if (!strength.ok) {
    return res.status(400).json({ error: strength.feedback });
  }

  await updateUserPassword(userId, password);
  // Revoke every existing session, then mint a fresh one for this request so
  // the user lands signed in on the new password.
  await deleteAllUserSessions(userId);
  await clearFailedLogins(userId);
  const sessionToken = await createSession(userId);
  setUserSession(req, res, sessionToken);
  await updateUserLastLogin(userId);
  await writeAuditLog({
    userId,
    event: "password.reset_completed",
    ip,
    userAgent: getRequestUserAgent(req as any),
  });
  return res.json({ user: publicUser(user) });
});

export default router;

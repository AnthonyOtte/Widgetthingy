import { Router } from "express";
import {
  SESSION_COOKIE,
  isValidSession,
  setSessionCookie,
  clearSessionCookie,
  verifyAdminPassword,
} from "../lib/security";

const router = Router();

// Small in-memory limiter to blunt online password guessing. Behind the Replit
// proxy req.ip is often the proxy address, so in practice this acts as a global
// cap on login attempts per window — fine for a single-admin app and enough to
// stop brute forcing without standing up extra infra.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now >= rec.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_ATTEMPTS;
}

// POST /auth/login — exchange the admin password for a signed session cookie.
router.post("/auth/login", (req, res) => {
  const ip = req.ip ?? "unknown";
  if (rateLimited(ip)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const { password } = (req.body ?? {}) as { password?: unknown };
  if (!verifyAdminPassword(password)) {
    return res.status(401).json({ error: "Invalid password" });
  }
  attempts.delete(ip);
  setSessionCookie(req, res);
  return res.json({ authenticated: true });
});

// POST /auth/logout — clear the session cookie.
router.post("/auth/logout", (req, res) => {
  clearSessionCookie(req, res);
  return res.json({ authenticated: false });
});

// GET /auth/session — lets the admin app decide whether to show the login screen.
router.get("/auth/session", (req, res) => {
  const token = (req as typeof req & { cookies?: Record<string, string> }).cookies?.[
    SESSION_COOKIE
  ];
  return res.json({ authenticated: isValidSession(token) });
});

export default router;

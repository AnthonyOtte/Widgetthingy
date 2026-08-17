import { Router, type IRouter, type Request } from "express";
import cors from "cors";
import healthRouter from "./health";
import widgetsRouter from "./widgets";
import sourcesRouter from "./sources";
import postsRouter from "./posts";
import googleRouter from "./google";
import linkedinRouter from "./linkedin";
import tiktokRouter from "./tiktok";
import feedRouter from "./feed";
import adminAuthRouter from "./admin-auth";
import userAuthRouter from "./user-auth";
import { oauthCallbackRouter, oauthStartRouter } from "./auth";
import widgetBundleRouter from "./widget-bundle";
import imageProxyRouter from "./image-proxy";
import storageRouter from "./storage";
import { requireUser } from "../middleware/requireUser";

const router: IRouter = Router();

// Origins allowed to make *credentialed* (cookie-bearing) admin requests.
// Exact origins only — never wildcard a shared domain like *.replit.dev, or any
// tenant on it could drive the authenticated API. Built from APP_BASE_URL (the
// admin's own origin) plus an optional comma-separated ADMIN_ALLOWED_ORIGINS.
function buildAdminAllowlist(): Set<string> {
  const list = new Set<string>();
  const add = (u?: string) => {
    if (!u) return;
    try {
      list.add(new URL(u).origin);
    } catch {
      /* ignore malformed origin */
    }
  };
  add(process.env.APP_BASE_URL);
  for (const o of (process.env.ADMIN_ALLOWED_ORIGINS ?? "").split(",")) {
    add(o.trim() || undefined);
  }
  return list;
}
const ADMIN_ALLOWLIST = buildAdminAllowlist();

// Public embeddable endpoints: any site may GET these (the widget bundle and the
// feed it renders). No credentials, read-only methods.
const publicCors = cors({
  origin: "*",
  methods: ["GET", "HEAD", "OPTIONS"],
  credentials: false,
});

// Everything else: reflect only allowlisted origins and allow credentials so the
// admin session cookie can ride along on cross-origin calls. Requests with no
// Origin header (curl, same-origin) are allowed through here — requireAdmin is
// the actual access gate, CORS only constrains which browser origins can read.
const adminCors = cors({
  origin(origin, cb) {
    if (!origin || ADMIN_ALLOWLIST.has(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
});

// req.path inside this router is mount-relative (the "/api" prefix is stripped).
function isPublicPath(p: string): boolean {
  return (
    p === "/widget.js" ||
    p === "/healthz" ||
    p === "/image" ||
    /\/feed$/.test(p) ||
    p.startsWith("/storage/objects/")
  );
}

// Choose the CORS policy per request by path: public endpoints stay open to all
// origins, management endpoints are origin-restricted + credentialed.
router.use((req: Request, res, next) => {
  if (isPublicPath(req.path)) return publicCors(req, res, next);
  return adminCors(req, res, next);
});

// CSRF defense-in-depth: CORS only stops a browser from *reading* a cross-origin
// response — the request still executes server-side. For state-changing methods
// we therefore reject any request whose Origin is present but not allowlisted,
// before it can reach a handler. Requests with no Origin (curl, server-to-server)
// are allowed through; the session cookie + requireAdmin remain the access gate.
// This closes the gap where a same-site sibling (e.g. another tenant on a shared
// domain) could ride a SameSite=Lax cookie into a mutation.
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
router.use((req: Request, res, next) => {
  if (!UNSAFE_METHODS.has(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !ADMIN_ALLOWLIST.has(origin)) {
    return res.status(403).json({ error: "Cross-origin request blocked" });
  }
  return next();
});

// --- Public routes (no authentication) ---
router.use(healthRouter); // GET /healthz
router.use(feedRouter); // GET /widgets/:id/feed (public embed data)
router.use(widgetBundleRouter); // GET /widget.js (public embed script)
router.use(imageProxyRouter); // GET /image?u= (public CDN media proxy)
router.use(storageRouter); // GET /storage/objects/* (cached media serving)
router.use(adminAuthRouter); // POST /auth/login, POST /auth/logout, GET /auth/session
router.use("/auth/user", userAuthRouter); // end-user auth: register/login/logout/me/magic-link
router.use(oauthCallbackRouter); // GET /auth/instagram/callback (protected by signed state)

// --- Everything below requires an authenticated user session ---
router.use(requireUser as any);
router.use(widgetsRouter);
router.use(sourcesRouter);
router.use(postsRouter);
router.use(googleRouter);
router.use(linkedinRouter);
router.use(tiktokRouter);
router.use(oauthStartRouter); // GET /auth/instagram/:widgetId (mints the signed state)

export default router;

import type { Request, Response, NextFunction } from "express";
import { SESSION_COOKIE, isValidSession } from "../lib/security";

// The real access gate for every management/quota endpoint. CORS is configured
// separately and is not a substitute for this — a non-browser client can ignore
// CORS entirely, so authorization must be enforced here on the server.
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = (req as Request & { cookies?: Record<string, string> }).cookies?.[
    SESSION_COOKIE
  ];
  if (!isValidSession(token)) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  next();
}

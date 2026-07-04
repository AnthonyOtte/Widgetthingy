// Middleware that validates the auth-kit session_token cookie and attaches
// the resolved userId to the request. Returns 401 for unauthenticated requests.
// This is the multi-tenant access gate — distinct from requireAdmin (which
// uses the legacy single-password admin session).
import type { Request, Response, NextFunction } from "express";
import { getSessionToken, validateSession } from "@anthonyotte/auth-kit/server";
import type { UserDb } from "@workspace/db";

export type AuthedRequest = Request & { userId: string };

export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = getSessionToken(req as any);
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const user = await validateSession<UserDb>(token);
  if (!user) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  (req as AuthedRequest).userId = user.id;
  next();
}

import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import legalRouter from "./routes/legal";
import { logger } from "./lib/logger";
import { assertSecurityConfig } from "./lib/security";
import { ensureAuthKit } from "./lib/authkit";

// Fail fast before the server starts: never run the admin API without an admin
// password and a session-signing secret configured.
assertSecurityConfig();
// Initialize auth-kit (db + tables + config) once before any request so the
// end-user auth helpers can read their lazy context.
ensureAuthKit();

const app: Express = express();

app.use((req: Request, res: Response, next: NextFunction) => {
  const host = req.headers.host ?? "";
  if (host.startsWith("www.")) {
    const apex = host.slice(4);
    return res.redirect(301, `https://${apex}${req.url}`);
  }
  next();
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Parse cookies so requireAdmin can read the signed session cookie. CORS is
// configured per-route inside the /api router (see ./routes), not globally,
// so public embed endpoints stay open while management routes are restricted.
app.use(cookieParser());
// JSON only: the admin client sends JSON, and the OAuth callback reads query
// params. We deliberately do NOT parse urlencoded bodies so a cross-site HTML
// form (a "simple request" that skips CORS preflight) cannot reach a mutation
// handler with a usable body.
app.use(express.json());

app.use("/api", router);
app.use("/", legalRouter);

export default app;

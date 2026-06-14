import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import legalRouter from "./routes/legal";
import { logger } from "./lib/logger";
import { assertSecurityConfig } from "./lib/security";

// Fail fast before the server starts: never run the admin API without an admin
// password and a session-signing secret configured.
assertSecurityConfig();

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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);
app.use("/", legalRouter);

export default app;

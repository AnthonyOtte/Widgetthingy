import app from "./app";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { sourcesTable, widgetsTable } from "@workspace/db/schema";
import { eq, inArray } from "drizzle-orm";
import { refreshByScrapingIfNeeded } from "./routes/posts";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Background feed refresh — runs once at startup (in case the server was down
// when the daily window elapsed) then repeats every 24 hours. This ensures
// Instagram CDN URLs (which expire in ~2–5 days) are refreshed daily even when
// the embedded widget has no visitors, preventing blank-image failures.
const BACKGROUND_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

async function refreshAllInstagramFeeds(): Promise<void> {
  try {
    // Find all widget IDs that have at least one "account" source (Apify path).
    const rows = await db
      .selectDistinct({ widgetId: sourcesTable.widgetId })
      .from(sourcesTable)
      .innerJoin(widgetsTable, eq(widgetsTable.id, sourcesTable.widgetId))
      .where(
        inArray(sourcesTable.type, ["account"])
      );

    if (rows.length === 0) return;

    logger.info({ count: rows.length }, "Background refresh: starting Instagram feeds");

    for (const { widgetId } of rows) {
      try {
        await refreshByScrapingIfNeeded(widgetId);
      } catch (err) {
        logger.warn({ err, widgetId }, "Background refresh: error for widget");
      }
    }

    logger.info({ count: rows.length }, "Background refresh: scheduled");
  } catch (err) {
    logger.error({ err }, "Background refresh: failed to query widgets");
  }
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Kick off immediately at startup, then repeat daily.
  setImmediate(() => {
    refreshAllInstagramFeeds().catch(() => {});
    setInterval(() => {
      refreshAllInstagramFeeds().catch(() => {});
    }, BACKGROUND_REFRESH_INTERVAL_MS).unref();
  });
});

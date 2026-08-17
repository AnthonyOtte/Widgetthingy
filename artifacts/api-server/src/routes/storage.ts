import { Router, type IRouter, type Request, type Response } from "express";
import { serveCachedMedia } from "../lib/imageCache";

const router: IRouter = Router();

// Only objects in the Instagram media cache namespace are served publicly.
// Pattern: ig-media/<widgetId>/<instagramId>
// Both IDs are nanoid/alphanumeric strings (letters, digits, hyphens, underscores).
// Anything outside this shape is rejected before touching GCS, preventing
// unauthenticated reads of unrelated bucket objects.
const IG_MEDIA_PATH = /^ig-media\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/;

/**
 * GET /storage/objects/ig-media/:widgetId/:instagramId
 *
 * Serve a cached Instagram media file from GCS.
 * Public — no auth required. Restricted to the ig-media namespace; all other
 * object paths return 404 without touching GCS.
 * Sends Cross-Origin-Resource-Policy: cross-origin so widget embeds on
 * arbitrary sites can display the image.
 */
router.get("/storage/objects/*objectPath", async (req: Request, res: Response) => {
  const rawParam = req.params.objectPath as string | string[];
  const objectPath = Array.isArray(rawParam) ? rawParam.join("/") : rawParam;

  if (!objectPath || !IG_MEDIA_PATH.test(objectPath)) {
    res.status(404).send("not found");
    return;
  }

  const served = await serveCachedMedia(objectPath, res);
  if (!served && !res.headersSent) {
    res.status(404).send("not found");
  }
});

export default router;

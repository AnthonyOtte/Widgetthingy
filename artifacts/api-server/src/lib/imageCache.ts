import { Storage } from "@google-cloud/storage";

// Replit sidecar-authenticated GCS client — same auth pattern as objectStorage.ts
const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

const gcs = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

function getBucket() {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not set");
  return gcs.bucket(bucketId);
}

// Deterministic GCS object name for an Instagram post's media.
// Path structure: ig-media/<widgetId>/<instagramId>
function objectName(widgetId: string, instagramId: string): string {
  return `ig-media/${widgetId}/${instagramId}`;
}

// End-anchored allowlist matching image-proxy.ts — only Meta and TikTok/ByteDance
// CDN hostnames over https are fetchable. Prevents SSRF if a scraped URL is hostile.
const ALLOWED_CDN_HOST =
  /(^|\.)cdninstagram\.com$|(^|\.)fbcdn\.net$|(^|\.)tiktokcdn\.com$|(^|\.)tiktokcdn-us\.com$|(^|\.)tiktokcdn-eu\.com$|(^|\.)muscdn\.com$|(^|\.)ibytedtos\.com$|(^|\.)bytecdn\.[a-z.]+$/i;

const DOWNLOAD_TIMEOUT_MS = 20_000;

/**
 * Download a CDN image/video thumbnail and store it in GCS.
 *
 * Returns the absolute serving URL on success, null on any failure.
 * Callers fall back to the raw CDN URL when null is returned so no post is
 * ever silently dropped — CDN URLs just have a shorter shelf life until the
 * next scrape retries the cache.
 *
 * Safety: only https URLs from approved CDN hostnames are fetched (SSRF guard).
 * APP_BASE_URL must be set; if absent we return null rather than persist a
 * root-relative path that would resolve against the embedding page's origin.
 */
export async function cacheMediaUrl(
  widgetId: string,
  instagramId: string,
  cdnUrl: string,
): Promise<string | null> {
  if (!process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID) return null;

  // Without APP_BASE_URL we cannot build an absolute URL — a root-relative
  // path would resolve against the host page in cross-origin embeds.
  const appBase = (process.env.APP_BASE_URL ?? "").replace(/\/$/, "");
  if (!appBase) return null;

  // Validate URL: must be https and from an allowed CDN host (SSRF guard).
  let target: URL;
  try {
    target = new URL(cdnUrl);
  } catch {
    return null;
  }
  if (target.protocol !== "https:" || !ALLOWED_CDN_HOST.test(target.hostname)) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    let upstream: Response;
    try {
      upstream = await fetch(target.toString(), {
        redirect: "follow",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!upstream.ok || !upstream.body) return null;

    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream";
    const buffer = Buffer.from(await upstream.arrayBuffer());

    const file = getBucket().file(objectName(widgetId, instagramId));
    await file.save(buffer, {
      metadata: { contentType },
      resumable: false,
    });

    return `${appBase}/api/storage/objects/${objectName(widgetId, instagramId)}`;
  } catch {
    return null;
  }
}

/**
 * Delete cached media objects for a specific set of instagram IDs.
 *
 * Call AFTER the DB rows have been committed so we never delete objects that
 * active DB rows still point to. Only pass instagramIds that are no longer
 * referenced (i.e. absent from the new post set).
 *
 * Failures are silently swallowed — orphan objects are harmless storage waste
 * and will be cleaned up on the next successful scrape cycle.
 */
export async function deleteStaleMediaObjects(
  widgetId: string,
  staleInstagramIds: string[],
): Promise<void> {
  if (!process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID) return;
  if (staleInstagramIds.length === 0) return;
  try {
    const bucket = getBucket();
    await Promise.all(
      staleInstagramIds.map((id) =>
        bucket
          .file(objectName(widgetId, id))
          .delete({ ignoreNotFound: true })
          .catch(() => {}),
      ),
    );
  } catch {
    // Swallow — cache cleanup is best-effort
  }
}

/**
 * Stream a cached media object as an HTTP response.
 * Returns false if the object is not found or any error occurs.
 */
export async function serveCachedMedia(
  objectPath: string,
  res: import("express").Response,
): Promise<boolean> {
  if (!process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID) return false;
  try {
    const bucket = getBucket();
    const file = bucket.file(objectPath);
    const [exists] = await file.exists();
    if (!exists) return false;

    const [metadata] = await file.getMetadata();
    const contentType =
      (metadata.contentType as string | undefined) || "application/octet-stream";
    const size = metadata.size ? String(metadata.size) : null;

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=2592000"); // 30 days
    if (size) res.setHeader("Content-Length", size);

    await new Promise<void>((resolve, reject) => {
      const stream = file.createReadStream();
      stream.on("error", reject);
      res.on("error", reject);
      stream.pipe(res);
      stream.on("end", resolve);
    });

    return true;
  } catch {
    return false;
  }
}

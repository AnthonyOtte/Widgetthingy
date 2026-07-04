import { Router, type IRouter } from "express";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

// Public media proxy. Instagram/Facebook/TikTok CDN media is served with
// `Cross-Origin-Resource-Policy: same-origin`, which browsers enforce for
// cross-origin <img>/<video>, so embedding those URLs directly on a customer
// page renders them blank (net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin). This
// route re-serves the same bytes from our own origin with a permissive CORP
// header so the widget can display them anywhere.

const router: IRouter = Router();

// End-anchored allowlist: only Meta and TikTok/ByteDance CDN hosts over https
// are fetchable, so this can never be turned into an open relay / SSRF vector.
// Each alternative is anchored with (^|\.) ... $ and escapes its dots.
const ALLOWED_HOST =
  /(^|\.)cdninstagram\.com$|(^|\.)fbcdn\.net$|(^|\.)tiktokcdn\.com$|(^|\.)tiktokcdn-us\.com$|(^|\.)tiktokcdn-eu\.com$|(^|\.)muscdn\.com$|(^|\.)ibytedtos\.com$|(^|\.)bytecdn\.[a-z.]+$/i;

const CONNECT_TIMEOUT_MS = 15000;

router.get("/image", async (req, res) => {
  const raw = typeof req.query.u === "string" ? req.query.u : "";
  if (!raw) {
    res.status(400).send("missing url");
    return;
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    res.status(400).send("bad url");
    return;
  }
  if (target.protocol !== "https:" || !ALLOWED_HOST.test(target.hostname)) {
    res.status(400).send("host not allowed");
    return;
  }

  // Guards initial connect + time-to-first-byte only. Cleared once the upstream
  // response arrives so large video streams over slow client links aren't cut off.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);

  try {
    const range = typeof req.headers.range === "string" ? req.headers.range : undefined;
    const upstream = await fetch(target.toString(), {
      redirect: "follow",
      signal: controller.signal,
      headers: range ? { Range: range } : {},
    });
    clearTimeout(timer);

    // 200 (full) and 206 (partial, for Range video requests) are both valid.
    if ((!upstream.ok && upstream.status !== 206) || !upstream.body) {
      res.status(502).send("upstream error");
      return;
    }

    res.status(upstream.status);
    for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    if (!upstream.headers.get("content-type")) {
      res.setHeader("Content-Type", "application/octet-stream");
    }
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=86400");

    // pipeline attaches error handling to both streams, so an aborted upstream
    // connection rejects here instead of crashing the process with an
    // unhandled 'error' event.
    await pipeline(
      Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]),
      res,
    );
  } catch {
    if (!res.headersSent) {
      res.status(502).send("fetch failed");
    } else {
      res.destroy();
    }
  } finally {
    clearTimeout(timer);
  }
});

export default router;

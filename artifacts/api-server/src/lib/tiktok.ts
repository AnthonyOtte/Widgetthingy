// TikTok data adapter — isolates the Apify "apidojo/tiktok-scraper" actor behind
// a clean, API-version-agnostic interface (mirrors lib/linkedin.ts).
//
// We never scrape TikTok directly. The admin adds public sources — a profile
// (@handle or profile URL), a hashtag, or a specific video URL; we hand each to
// an Apify actor (server-side, with our API token) which returns recent videos
// as JSON. The exported shape is deliberately independent of any one actor's
// field names so callers don't care which actor is configured — all the messy,
// best-effort field mapping is contained here.
//
// Config (env):
//   APIFY_TOKEN         - required; the Apify API token (stored as a secret).
//   APIFY_TIKTOK_ACTOR  - optional; the actor id. Accepts either "user/actor"
//                         or "user~actor" form. Defaults to apidojo/tiktok-scraper.

const API_TOKEN = process.env.APIFY_TOKEN ?? "";

// Apify actor ids in the REST path use "~" between owner and name. Accept the
// more familiar "owner/name" form too and normalize it.
const RAW_ACTOR = process.env.APIFY_TIKTOK_ACTOR ?? "apidojo/tiktok-scraper";
const ACTOR_ID = RAW_ACTOR.trim().replace("/", "~");

const DEFAULT_MAX_POSTS = 30;
// Apify run-sync can take a while for a fresh scrape; cap how long we'll block.
const RUN_TIMEOUT_MS = 120_000;

export function isTiktokConfigured(): boolean {
  return API_TOKEN.length > 0;
}

// ---------------------------------------------------------- source parsing --
export type TiktokSourceType = "profile" | "hashtag" | "video";

// Normalize a profile source to a canonical "@handle" and a public profile URL.
// Accepts "@handle", "handle", or a full tiktok.com/@handle URL.
export function normalizeProfile(raw: string): { handle: string; url: string } | null {
  let s = (raw ?? "").trim();
  if (!s) return null;
  // Pull the handle out of a URL if one was pasted.
  const urlMatch = s.match(/tiktok\.com\/@([A-Za-z0-9._]+)/i);
  if (urlMatch) s = urlMatch[1];
  s = s.replace(/^@+/, "").trim();
  if (!/^[A-Za-z0-9._]{1,30}$/.test(s)) return null;
  return { handle: `@${s}`, url: `https://www.tiktok.com/@${s}` };
}

// Normalize a hashtag source to a canonical tag (no leading #).
export function normalizeHashtag(raw: string): string | null {
  let s = (raw ?? "").trim();
  if (!s) return null;
  const urlMatch = s.match(/tiktok\.com\/tag\/([^/?#]+)/i);
  if (urlMatch) s = decodeURIComponent(urlMatch[1]);
  s = s.replace(/^#+/, "").trim();
  if (!/^[A-Za-z0-9_\u00C0-\uFFFF]{1,60}$/.test(s)) return null;
  return s;
}

// Validate/normalize a specific video URL. Must be a tiktok.com host.
export function normalizeVideoUrl(raw: string): string | null {
  let s = (raw ?? "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    if (host !== "tiktok.com" && !host.endsWith(".tiktok.com")) return null;
    u.search = "";
    u.hash = "";
    let out = u.toString();
    if (out.endsWith("/")) out = out.slice(0, -1);
    return out;
  } catch {
    return null;
  }
}

// Validate a raw source value for a given type. Returns the normalized value or
// null when invalid. Used by the route layer to reject bad input.
export function normalizeSource(type: TiktokSourceType, value: string): string | null {
  if (type === "profile") return normalizeProfile(value)?.handle ?? null;
  if (type === "hashtag") return normalizeHashtag(value);
  if (type === "video") return normalizeVideoUrl(value);
  return null;
}

// ------------------------------------------------------------------- types --
export type RawTiktokPost = {
  postKey: string;
  caption: string | null;
  postUrl: string | null;
  coverUrl: string | null;
  videoUrl: string | null;
  authorName: string | null;
  authorHandle: string | null;
  authorAvatarUrl: string | null;
  likeCount: number | null;
  commentCount: number | null;
  viewCount: number | null;
  shareCount: number | null;
  publishedAt: string | null; // ISO
};

export type TiktokAuthorMeta = {
  handle: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  followerCount: number | null;
  videoCount: number | null;
};

export type TiktokDetails = {
  author: TiktokAuthorMeta | null;
  posts: RawTiktokPost[];
};

// A result type that distinguishes a genuine API failure from a successful call
// that simply returned no data — only failures should preserve a stale cache.
export type Result<T> = { ok: true; value: T } | { ok: false };
const FAIL = { ok: false } as const;

// ----------------------------------------------------------------- helpers --
type Json = Record<string, unknown>;

function isObj(v: unknown): v is Json {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function get(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const part of path.split(".")) {
    if (!isObj(cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

function firstString(obj: unknown, paths: string[]): string | null {
  for (const p of paths) {
    const v = get(obj, p);
    if (typeof v === "string" && v.trim().length > 0) return v.trim();
  }
  return null;
}

function firstNumber(obj: unknown, paths: string[]): number | null {
  for (const p of paths) {
    const v = get(obj, p);
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) {
      return Number(v);
    }
  }
  return null;
}

// Cover/thumbnail image across the many shapes actors use.
function extractCover(item: Json): string | null {
  const direct = firstString(item, [
    "coverUrl",
    "cover",
    "covers.default",
    "covers.origin",
    "videoMeta.coverUrl",
    "videoMeta.cover",
    "video.cover",
    "video.originCover",
    "video.dynamicCover",
    "thumbnail",
    "thumbnailUrl",
    "imageUrl",
  ]);
  if (direct) return direct;
  for (const key of ["covers", "images"]) {
    const arr = (item as Json)[key];
    if (Array.isArray(arr)) {
      for (const m of arr) {
        if (typeof m === "string" && m.trim()) return m.trim();
        const u = firstString(m, ["url", "src"]);
        if (u) return u;
      }
    }
  }
  return null;
}

function extractVideoUrl(item: Json): string | null {
  return firstString(item, [
    "videoUrl",
    "video.playAddr",
    "video.downloadAddr",
    "videoMeta.downloadAddr",
    "mediaUrls.0",
    "webVideoUrl",
    "url",
    "postPage",
  ]);
}

function normalizePost(item: Json, index: number): RawTiktokPost {
  const postUrl = firstString(item, [
    "webVideoUrl",
    "postPage",
    "shareUrl",
    "url",
    "videoUrl",
  ]);
  const postKey =
    firstString(item, ["id", "videoId", "awemeId", "aweme_id"]) ??
    postUrl ??
    `post_${index}`;

  const publishedRaw = firstString(item, ["createTimeISO", "createTimeIso", "createDate", "date"]);
  let publishedAt: string | null = null;
  if (publishedRaw) {
    const d = new Date(publishedRaw);
    if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString();
  }
  if (!publishedAt) {
    const ts = firstNumber(item, ["createTime", "createtime", "timestamp"]);
    if (ts) {
      const ms = ts < 1e12 ? ts * 1000 : ts;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString();
    }
  }

  const authorHandle =
    firstString(item, [
      "authorMeta.name",
      "author.uniqueId",
      "author.unique_id",
      "authorName",
      "author",
    ]) ?? null;

  return {
    postKey,
    caption: firstString(item, ["text", "desc", "description", "caption", "title"]),
    postUrl,
    coverUrl: extractCover(item),
    videoUrl: extractVideoUrl(item),
    authorName: firstString(item, [
      "authorMeta.nickName",
      "authorMeta.nickname",
      "author.nickname",
      "author.nickName",
      "nickname",
    ]) ?? authorHandle,
    authorHandle: authorHandle ? authorHandle.replace(/^@+/, "") : null,
    authorAvatarUrl: firstString(item, [
      "authorMeta.avatar",
      "author.avatarThumb",
      "author.avatarMedium",
      "author.avatarLarger",
      "avatar",
    ]),
    likeCount: firstNumber(item, [
      "diggCount",
      "stats.diggCount",
      "statistics.diggCount",
      "likes",
      "likeCount",
      "playCount.digg",
    ]),
    commentCount: firstNumber(item, [
      "commentCount",
      "stats.commentCount",
      "statistics.commentCount",
      "comments",
    ]),
    viewCount: firstNumber(item, [
      "playCount",
      "stats.playCount",
      "statistics.playCount",
      "views",
      "viewCount",
    ]),
    shareCount: firstNumber(item, [
      "shareCount",
      "stats.shareCount",
      "statistics.shareCount",
      "shares",
    ]),
    publishedAt,
  };
}

// Derive author/profile metadata. Some actors return a dedicated authorMeta
// object; otherwise we fall back to the author info carried on the first post.
function extractAuthor(items: Json[]): TiktokAuthorMeta | null {
  const src = items.find((it) => isObj(it.authorMeta) || isObj(it.author)) ?? items[0];
  if (!src) return null;
  const authorish =
    (isObj(src.authorMeta) && src.authorMeta) ||
    (isObj(src.author) && src.author) ||
    src;

  const handle = firstString(authorish, ["name", "uniqueId", "unique_id"]);
  return {
    handle: handle ? handle.replace(/^@+/, "") : null,
    displayName: firstString(authorish, ["nickName", "nickname", "signature"]),
    avatarUrl: firstString(authorish, ["avatar", "avatarThumb", "avatarMedium", "avatarLarger"]),
    profileUrl:
      firstString(authorish, ["profileUrl", "url"]) ??
      (handle ? `https://www.tiktok.com/@${handle.replace(/^@+/, "")}` : null),
    followerCount: firstNumber(authorish, ["fans", "followerCount", "followers", "followerCountRaw"]),
    videoCount: firstNumber(authorish, ["video", "videoCount", "videos", "aweme_count"]),
  };
}

// ------------------------------------------------------------------- fetch --
// Call the Apify actor synchronously and read its dataset items. We send a
// superset of the common input keys actors use for each source type; actors
// ignore keys they don't recognize, which keeps us resilient across actors.
export async function fetchTiktok(
  type: TiktokSourceType,
  value: string,
  maxPosts = DEFAULT_MAX_POSTS
): Promise<Result<TiktokDetails>> {
  if (!API_TOKEN) return FAIL;
  const limit = Math.max(1, Math.min(maxPosts, 100));

  const input: Json = {
    resultsPerPage: limit,
    maxItems: limit,
    limit,
    shouldDownloadCovers: false,
    shouldDownloadVideos: false,
    shouldDownloadSubtitles: false,
    proxyConfiguration: { useApifyProxy: true },
  };

  if (type === "profile") {
    const p = normalizeProfile(value);
    if (!p) return FAIL;
    const handle = p.handle.replace(/^@+/, "");
    input.profiles = [handle];
    input.startUrls = [p.url];
  } else if (type === "hashtag") {
    const tag = normalizeHashtag(value);
    if (!tag) return FAIL;
    input.hashtags = [tag];
    input.startUrls = [`https://www.tiktok.com/tag/${encodeURIComponent(tag)}`];
  } else if (type === "video") {
    const url = normalizeVideoUrl(value);
    if (!url) return FAIL;
    input.postURLs = [url];
    input.startUrls = [url];
  } else {
    return FAIL;
  }

  const endpoint = `https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items?token=${API_TOKEN}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RUN_TIMEOUT_MS);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    if (!res.ok) return FAIL;

    const data = (await res.json()) as unknown;
    const items: Json[] = Array.isArray(data) ? data.filter(isObj) : [];
    const posts = items
      .map((it, i) => normalizePost(it, i))
      .filter((p) => p.postUrl || p.coverUrl || p.caption);
    // Only a profile source carries a meaningful author profile to surface in
    // the widget header.
    const author = type === "profile" ? extractAuthor(items) : null;

    return { ok: true, value: { author, posts } };
  } catch {
    return FAIL;
  } finally {
    clearTimeout(timer);
  }
}

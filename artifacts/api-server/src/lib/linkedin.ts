// LinkedIn data adapter — isolates the Apify "LinkedIn Company Posts" actor
// behind a clean, API-version-agnostic interface (mirrors lib/google.ts).
//
// We never scrape LinkedIn directly. The admin pastes a public company/profile
// URL; we hand it to an Apify actor (server-side, with our API token) which
// returns the recent posts as JSON. The exported shape is deliberately
// independent of any one actor's field names so callers don't care which actor
// is configured — all the messy, best-effort field mapping is contained here.
//
// Config (env):
//   APIFY_TOKEN          - required; the Apify API token (stored as a secret).
//   APIFY_LINKEDIN_ACTOR - optional; the actor id. Accepts either "user/actor"
//                          or "user~actor" form. Defaults to a company-posts actor.

const API_TOKEN = process.env.APIFY_TOKEN ?? "";

// Apify actor ids in the REST path use "~" between owner and name. Accept the
// more familiar "owner/name" form too and normalize it.
const RAW_ACTOR = process.env.APIFY_LINKEDIN_ACTOR ?? "apimaestro/linkedin-company-posts";
const ACTOR_ID = RAW_ACTOR.trim().replace("/", "~");

const DEFAULT_MAX_POSTS = 25;
// Apify run-sync can take a while for a fresh scrape; cap how long we'll block.
const RUN_TIMEOUT_MS = 120_000;

export function isLinkedinConfigured(): boolean {
  return API_TOKEN.length > 0;
}

// Accept public LinkedIn company or profile URLs only. We keep this permissive
// about the path (company/, school/, in/, etc.) but strict about the host so we
// never forward an arbitrary URL to the actor.
export function isValidLinkedinUrl(raw: string): boolean {
  try {
    const u = new URL(normalizeLinkedinUrl(raw));
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    return host === "linkedin.com" || host.endsWith(".linkedin.com");
  } catch {
    return false;
  }
}

// Trim, default to https, and drop tracking query/hash so the same company maps
// to a stable URL (the equivalent of a placeId).
export function normalizeLinkedinUrl(raw: string): string {
  let s = (raw ?? "").trim();
  if (!s) return s;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    u.search = "";
    u.hash = "";
    // strip trailing slash for stability
    let out = u.toString();
    if (out.endsWith("/")) out = out.slice(0, -1);
    return out;
  } catch {
    return s;
  }
}

export type RawLinkedinPost = {
  postKey: string;
  text: string | null;
  postUrl: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  authorName: string | null;
  authorAvatarUrl: string | null;
  likeCount: number | null;
  commentCount: number | null;
  repostCount: number | null;
  relativeTime: string | null;
  publishedAt: string | null; // ISO
};

export type LinkedinCompanyMeta = {
  name: string;
  tagline: string | null;
  logoUrl: string | null;
  followerCount: number | null;
  profileLink: string | null;
};

export type LinkedinDetails = {
  company: LinkedinCompanyMeta;
  posts: RawLinkedinPost[];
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

// Pull the first present value across a list of dotted paths (e.g. "stats.likes").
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

// Find a usable media image url across the many shapes actors use.
function extractImage(item: Json): string | null {
  const direct = firstString(item, [
    "imageUrl",
    "image",
    "thumbnail",
    "thumbnailUrl",
    "media.url",
    "media.thumbnail",
  ]);
  if (direct) return direct;
  // arrays of media/images
  for (const key of ["images", "media", "mediaItems", "attachments"]) {
    const arr = (item as Json)[key];
    if (Array.isArray(arr)) {
      for (const m of arr) {
        const u = firstString(m, ["url", "imageUrl", "image", "src", "thumbnail"]);
        if (u) return u;
      }
    }
  }
  return null;
}

function extractVideo(item: Json): string | null {
  const direct = firstString(item, ["videoUrl", "video", "media.videoUrl"]);
  if (direct) return direct;
  for (const key of ["media", "videos", "attachments"]) {
    const arr = (item as Json)[key];
    if (Array.isArray(arr)) {
      for (const m of arr) {
        if (isObj(m) && /video/i.test(String(m.type ?? ""))) {
          const u = firstString(m, ["url", "videoUrl", "src"]);
          if (u) return u;
        }
      }
    }
  }
  return null;
}

function normalizePost(item: Json, index: number): RawLinkedinPost {
  const postUrl = firstString(item, ["url", "postUrl", "link", "postLink", "shareUrl"]);
  const postKey =
    firstString(item, ["urn", "full_urn", "activityUrn", "id", "postId"]) ??
    postUrl ??
    `post_${index}`;

  const publishedRaw = firstString(item, [
    "postedAtISO",
    "publishedAt",
    "posted_at.date",
    "postedAt.date",
    "date",
    "postedAt",
    "publishedDate",
    "time",
  ]);
  let publishedAt: string | null = null;
  if (publishedRaw) {
    const d = new Date(publishedRaw);
    if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString();
  }
  if (!publishedAt) {
    const ts = firstNumber(item, ["timestamp", "posted_at.timestamp", "postedAt.timestamp"]);
    if (ts) {
      // tolerate seconds vs milliseconds epoch
      const ms = ts < 1e12 ? ts * 1000 : ts;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString();
    }
  }

  return {
    postKey,
    text: firstString(item, ["text", "content", "postText", "commentary", "description"]),
    postUrl,
    imageUrl: extractImage(item),
    videoUrl: extractVideo(item),
    authorName: firstString(item, [
      "author.name",
      "author.fullName",
      "company.name",
      "actor.name",
      "authorName",
    ]),
    authorAvatarUrl: firstString(item, [
      "author.logo",
      "author.logoUrl",
      "author.profilePicture",
      "author.picture",
      "company.logo",
      "actor.image",
    ]),
    likeCount: firstNumber(item, [
      "stats.total_reactions",
      "stats.totalReactions",
      "stats.likes",
      "stats.numLikes",
      "socialCounts.numLikes",
      "reactionsCount",
      "numLikes",
      "likesCount",
      "likeCount",
      "totalReactionCount",
      "reactions",
    ]),
    commentCount: firstNumber(item, [
      "stats.comments",
      "stats.numComments",
      "socialCounts.numComments",
      "commentsCount",
      "commentCount",
      "numComments",
    ]),
    repostCount: firstNumber(item, [
      "stats.reposts",
      "stats.shares",
      "stats.numShares",
      "socialCounts.numShares",
      "repostsCount",
      "repostCount",
      "sharesCount",
      "numShares",
    ]),
    relativeTime: firstString(item, [
      "postedAtText",
      "posted_at.relative",
      "postedAt.relative",
      "relativeTime",
      "timeText",
    ]),
    publishedAt,
  };
}

// Derive company metadata. Some actors return a dedicated company/author object;
// otherwise we fall back to the author info carried on the first post.
function extractCompany(items: Json[], fallbackUrl: string): LinkedinCompanyMeta {
  const src = items.find((it) => isObj(it.author) || isObj(it.company) || isObj(it.actor)) ?? items[0] ?? {};
  const authorish = (isObj(src.author) && src.author) ||
    (isObj(src.company) && src.company) ||
    (isObj(src.actor) && src.actor) ||
    src;

  return {
    name:
      firstString(authorish, ["name", "fullName", "title"]) ??
      firstString(src, ["companyName", "authorName"]) ??
      "LinkedIn",
    tagline: firstString(authorish, ["tagline", "description", "headline", "subtitle"]),
    logoUrl: firstString(authorish, ["logo", "logoUrl", "image", "picture", "profilePicture"]),
    followerCount: firstNumber(authorish, ["followerCount", "followers", "numFollowers"]),
    profileLink: firstString(authorish, ["url", "link", "profileUrl"]) ?? fallbackUrl,
  };
}

// ------------------------------------------------------------------- fetch --
// Call the Apify actor synchronously and read its dataset items. We send a
// superset of the common input keys actors use for a target URL/limit; actors
// ignore keys they don't recognize, which keeps us resilient across actors.
export async function fetchCompanyPosts(
  profileUrl: string,
  maxPosts = DEFAULT_MAX_POSTS
): Promise<Result<LinkedinDetails>> {
  if (!API_TOKEN) return FAIL;
  const url = normalizeLinkedinUrl(profileUrl);
  if (!isValidLinkedinUrl(url)) return FAIL;

  const limit = Math.max(1, Math.min(maxPosts, 50));
  const input = {
    urls: [url],
    companyUrl: url,
    profileUrl: url,
    identifier: url,
    username: url,
    maxPosts: limit,
    limit,
    page_number: 1,
  };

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
    // An empty array is a successful, empty result — not a failure. We still
    // need company meta though; without any item we can't derive it, so treat a
    // totally empty response as success with the URL as the only known field.
    const posts = items.map((it, i) => normalizePost(it, i)).filter((p) => p.text || p.imageUrl || p.postUrl);
    const company = extractCompany(items, url);

    return { ok: true, value: { company, posts } };
  } catch {
    return FAIL;
  } finally {
    clearTimeout(timer);
  }
}

// Embeddable widget bundle (IIFE) — renders either an Instagram feed or a
// Google Reviews block from a single unified /feed endpoint.
// Usage: <script src="/api/widget.js" data-widget-id="WIDGET_ID"></script>

(function () {
  const API_BASE =
    (document.currentScript as HTMLScriptElement | null)?.src.replace(
      /\/api\/widget\.js.*$/,
      ""
    ) ?? "";

  // Posts fetched on first paint. Load More then pages by the layout's active
  // columns × rows from the server.
  const INITIAL_PAGE = 6;

  // Single path for talking to the unified feed endpoint. Pagination params are
  // optional so the first paint and Load More share one code path. (Non-Instagram
  // feeds ignore limit/offset server-side, so passing them is harmless.)
  async function fetchFeed(
    widgetId: string,
    opts?: { offset?: number; limit?: number }
  ): Promise<Feed> {
    const qs = new URLSearchParams();
    if (opts?.limit != null) qs.set("limit", String(opts.limit));
    if (opts?.offset != null) qs.set("offset", String(opts.offset));
    const q = qs.toString();
    const res = await fetch(`${API_BASE}/api/widgets/${widgetId}/feed${q ? `?${q}` : ""}`);
    if (!res.ok) throw new Error("Failed to load feed");
    return (await res.json()) as Feed;
  }

  // ---------------------------------------------------------------- types ----
  interface Post {
    id: string;
    mediaType: string;
    mediaUrl: string;
    thumbnailUrl: string | null;
    permalink: string;
    caption: string | null;
    likeCount: number | null;
    commentsCount: number | null;
    timestamp: string;
    username: string | null;
  }

  interface Account {
    username: string;
    displayName: string | null;
    profilePicUrl: string | null;
    followerCount: number | null;
    followingCount?: number | null;
    postCount?: number | null;
  }

  interface InstagramConfig {
    layout?: {
      type?: "grid" | "slider";
      columns?: number;
      columnsMode?: "auto" | "manual";
      rows?: number;
      gap?: string;
      width?: string;
      feedTitle?: string;
      mobileBreakpoints?: { breakpoint?: number; columns?: number; rows?: number }[];
      sliderSettings?: { autoplay?: boolean; autoplayInterval?: number; loop?: boolean; arrows?: boolean; arrowStyle?: "solid" | "glass" | "minimal"; arrowShape?: "chevron" | "arrow" | "triangle"; arrowPosition?: "inside" | "edge" | "outside"; arrowOpacity?: number };
    };
    header?: {
      show?: boolean;
      showAvatar?: boolean;
      showName?: boolean;
      showUsername?: boolean;
      showPostCount?: boolean;
      showFollowerCount?: boolean;
      showFollowingCount?: boolean;
      showFollowButton?: boolean;
      title?: string;
    };
    post?: {
      style?: number;
      aspectRatio?: "1:1" | "4:5";
      elements?: {
        user?: boolean;
        date?: boolean;
        instagramLink?: boolean;
        likesCount?: boolean;
        commentsCount?: boolean;
        share?: boolean;
        text?: boolean;
      };
      clickAction?: "popup" | "instagram" | "none";
      callToAction?: { enabled?: boolean; label?: string; url?: string };
    };
    popup?: {
      elements?: {
        user?: boolean;
        followButton?: boolean;
        instagramLink?: boolean;
        likesCount?: boolean;
        share?: boolean;
        text?: boolean;
        comments?: boolean;
        date?: boolean;
      };
    };
    style?: {
      colorScheme?: string;
      postStyle?: { bgColor?: string; textColor?: string; linksColor?: string };
      loadMoreButton?: { bgColor?: string; textColor?: string; enabled?: boolean };
      popup?: { bgColor?: string; textColor?: string };
      customCss?: string;
    };
    filters?: { maxPosts?: number };
  }

  interface Review {
    id: string;
    authorName: string;
    authorPhotoUrl: string | null;
    authorUri: string | null;
    rating: number;
    text: string | null;
    relativeTime: string | null;
    publishTime: string | null;
    language: string | null;
  }

  interface Place {
    placeId: string;
    name: string;
    address: string | null;
    rating: number | null;
    userRatingsTotal: number | null;
    googleMapsUri: string | null;
    writeReviewUri: string;
  }

  interface GoogleConfig {
    layout?: {
      type?: "grid" | "list" | "carousel" | "badge";
      columns?: number;
      gap?: string;
      width?: string;
      maxReviews?: number;
      sliderSettings?: { autoplay?: boolean; autoplayInterval?: number; loop?: boolean; arrows?: boolean };
    };
    header?: {
      show?: boolean;
      showOverallRating?: boolean;
      showReviewCount?: boolean;
      showWriteReview?: boolean;
      showViewOnGoogle?: boolean;
      title?: string;
    };
    card?: {
      elements?: {
        authorPhoto?: boolean;
        authorName?: boolean;
        stars?: boolean;
        date?: boolean;
        reviewText?: boolean;
        googleLogo?: boolean;
      };
      textMaxLength?: number;
      border?: boolean;
    };
    filters?: { minRating?: number };
    sorting?: "relevant" | "newest" | "highest" | "lowest";
    style?: {
      colorScheme?: "light" | "dark";
      bgColor?: string;
      textColor?: string;
      accentColor?: string;
      starColor?: string;
      customCss?: string;
    };
    settings?: { language?: string };
  }

  interface LinkedinPostItem {
    id: string;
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
    publishedAt: string | null;
  }

  interface LinkedinCompanyMeta {
    profileUrl: string;
    name: string;
    tagline: string | null;
    logoUrl: string | null;
    followerCount: number | null;
    profileLink: string | null;
  }

  interface LinkedinConfig {
    layout?: {
      type?: "grid" | "list" | "carousel" | "masonry";
      columns?: number;
      gap?: string;
      width?: string;
      maxPosts?: number;
      sliderSettings?: { autoplay?: boolean; autoplayInterval?: number; loop?: boolean; arrows?: boolean };
    };
    header?: {
      show?: boolean;
      showLogo?: boolean;
      showName?: boolean;
      showTagline?: boolean;
      showFollowers?: boolean;
      showFollowButton?: boolean;
      title?: string;
    };
    post?: {
      elements?: {
        authorAvatar?: boolean;
        authorName?: boolean;
        date?: boolean;
        text?: boolean;
        media?: boolean;
        likes?: boolean;
        comments?: boolean;
        reposts?: boolean;
        linkedinLogo?: boolean;
      };
      textMaxLength?: number;
      clickAction?: "linkedin" | "none";
    };
    style?: {
      colorScheme?: "light" | "dark";
      bgColor?: string;
      textColor?: string;
      accentColor?: string;
      borderColor?: string;
      customCss?: string;
    };
    settings?: { showBranding?: boolean };
  }

  interface TiktokPostItem {
    id: string;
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
    publishedAt: string | null;
  }

  interface TiktokAccountMeta {
    handle: string | null;
    displayName: string | null;
    avatarUrl: string | null;
    profileUrl: string | null;
    followerCount: number | null;
    videoCount: number | null;
  }

  interface TiktokConfig {
    layout?: {
      type?: "grid" | "list" | "carousel" | "masonry";
      columns?: number;
      gap?: string;
      width?: string;
      maxPosts?: number;
      sliderSettings?: { autoplay?: boolean; autoplayInterval?: number; loop?: boolean; arrows?: boolean };
    };
    header?: {
      show?: boolean;
      showAvatar?: boolean;
      showName?: boolean;
      showHandle?: boolean;
      showFollowers?: boolean;
      showFollowButton?: boolean;
      title?: string;
    };
    post?: {
      elements?: {
        cover?: boolean;
        caption?: boolean;
        author?: boolean;
        date?: boolean;
        views?: boolean;
        likes?: boolean;
        comments?: boolean;
        tiktokLogo?: boolean;
      };
      aspectRatio?: "9:16" | "1:1";
      captionMaxLength?: number;
      clickAction?: "tiktok" | "none";
    };
    style?: {
      colorScheme?: "light" | "dark";
      bgColor?: string;
      textColor?: string;
      accentColor?: string;
      borderColor?: string;
      customCss?: string;
    };
    settings?: { showBranding?: boolean };
  }

  interface Feed {
    type: "instagram" | "google_reviews" | "linkedin" | "tiktok";
    config: (InstagramConfig & { google?: GoogleConfig; linkedin?: LinkedinConfig; tiktok?: TiktokConfig }) | null;
    items: Post[] | Review[] | LinkedinPostItem[] | TiktokPostItem[];
    meta: { account?: Account | null; place?: Place | null; company?: LinkedinCompanyMeta | null; tiktok?: TiktokAccountMeta | null };
    total: number;
    hasMore?: boolean;
  }

  // -------------------------------------------------------------- helpers ----
  function css(styles: Record<string, string>): string {
    return Object.entries(styles)
      .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`)
      .join(";");
  }

  function formatDate(ts: string): string {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  // Instagram/Facebook CDN media is served with Cross-Origin-Resource-Policy:
  // same-origin, so browsers refuse to render it via <img>/<video> on any other
  // domain (net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin). Route those URLs through
  // our own /api/image proxy, which re-serves the bytes with a permissive CORP
  // header. Non-CDN URLs (data:, blob:, anything else) are returned untouched.
  function proxyMedia(url: string | null | undefined): string {
    if (!url) return "";
    try {
      const host = new URL(url, API_BASE || location.href).hostname;
      if (
        /(^|\.)cdninstagram\.com$/i.test(host) ||
        /(^|\.)fbcdn\.net$/i.test(host) ||
        /(^|\.)tiktokcdn(-us)?\.com$/i.test(host) ||
        /(^|\.)tiktokcdn-eu\.com$/i.test(host) ||
        /(^|\.)muscdn\.com$/i.test(host) ||
        /(^|\.)ibytedtos\.com$/i.test(host) ||
        /(^|\.)bytecdn\.[a-z.]+$/i.test(host)
      ) {
        return `${API_BASE}/api/image?u=${encodeURIComponent(url)}`;
      }
    } catch {
      /* not an absolute URL — leave as-is */
    }
    return url;
  }

  function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    style?: Record<string, string>,
    text?: string
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (style) node.style.cssText = css(style);
    if (text != null) node.textContent = text;
    return node;
  }

  // Five-star bar with fractional fill (works for whole and decimal ratings).
  function starBar(rating: number, fontSize: string, color: string, emptyColor: string): HTMLElement {
    const wrap = el("span", { position: "relative", display: "inline-block", lineHeight: "1", fontSize, whiteSpace: "nowrap" });
    const base = el("span", { color: emptyColor, letterSpacing: "2px" }, "★★★★★");
    const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
    const fill = el("span", {
      color,
      letterSpacing: "2px",
      position: "absolute",
      top: "0",
      left: "0",
      overflow: "hidden",
      whiteSpace: "nowrap",
      width: `${pct}%`,
    }, "★★★★★");
    wrap.appendChild(base);
    wrap.appendChild(fill);
    return wrap;
  }

  function googleG(size: number): HTMLElement {
    const span = el("span", { display: "inline-flex", flex: "0 0 auto", lineHeight: "0" });
    span.innerHTML =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">` +
      `<path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>` +
      `<path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>` +
      `<path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>` +
      `<path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>` +
      `</svg>`;
    return span;
  }

  function avatarInitial(name: string, size: number, accent: string): HTMLElement {
    const d = el("div", {
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: "50%",
      background: accent,
      color: "#fff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: `${Math.round(size * 0.42)}px`,
      fontWeight: "600",
      flex: "0 0 auto",
    }, (name.trim()[0] ?? "?").toUpperCase());
    return d;
  }

  // ------------------------------------------------- instagram rendering ----
  interface IgPalette {
    bg: string; text: string; link: string;
    btnBg: string; btnText: string;
    popupBg: string; popupText: string;
    muted: string; border: string;
  }

  // 11 named color presets (+ "Custom" via per-element overrides) mirroring the
  // schemes offered in the admin. Each is a base palette; muted/border are derived.
  const IG_SCHEMES: Record<string, Omit<IgPalette, "muted" | "border">> = {
    Default:      { bg: "transparent", text: "#262626", link: "#3d5af1", btnBg: "#3d5af1", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#262626" },
    Sky:          { bg: "#eef6ff", text: "#0b3a66", link: "#1d9bf0", btnBg: "#1d9bf0", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#0b3a66" },
    Dark:         { bg: "#1c1c1e", text: "#f2f2f7", link: "#5e9bff", btnBg: "#5e9bff", btnText: "#0b0b0c", popupBg: "#1c1c1e", popupText: "#f2f2f7" },
    Emerald:      { bg: "#effdf4", text: "#064e3b", link: "#10b981", btnBg: "#10b981", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#064e3b" },
    Jeans:        { bg: "#eef2f7", text: "#1e3a5f", link: "#3b6ea5", btnBg: "#3b6ea5", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#1e3a5f" },
    Leather:      { bg: "#f5efe6", text: "#4a2f1b", link: "#a0522d", btnBg: "#8b5a2b", btnText: "#ffffff", popupBg: "#fbf7f0", popupText: "#4a2f1b" },
    Light:        { bg: "#fafafa", text: "#1a1a1a", link: "#555555", btnBg: "#1a1a1a", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#1a1a1a" },
    "Night Life": { bg: "#15121f", text: "#f3e9ff", link: "#c084fc", btnBg: "#a855f7", btnText: "#ffffff", popupBg: "#1d1730", popupText: "#f3e9ff" },
    Orange:       { bg: "#fff7ed", text: "#7c2d12", link: "#f97316", btnBg: "#f97316", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#7c2d12" },
    "Red Power":  { bg: "#fff1f0", text: "#7f1d1d", link: "#ef4444", btnBg: "#dc2626", btnText: "#ffffff", popupBg: "#ffffff", popupText: "#7f1d1d" },
    Yellow:       { bg: "#fffbeb", text: "#713f12", link: "#d97706", btnBg: "#f59e0b", btnText: "#1a1a1a", popupBg: "#ffffff", popupText: "#713f12" },
  };

  function isDarkColor(hex: string): boolean {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return false;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b < 140;
  }

  function resolveIgPalette(config: InstagramConfig): IgPalette {
    const style = config.style ?? {};
    const name = style.colorScheme ?? "Default";
    const ps = style.postStyle ?? {};
    const lm = style.loadMoreButton ?? {};
    const pp = style.popup ?? {};
    // Start from the named scheme, or build from scratch for "Custom" / unknown
    const schemeBase = IG_SCHEMES[name] ?? {
      bg:        ps.bgColor    ?? "transparent",
      text:      ps.textColor  ?? "#262626",
      link:      ps.linksColor ?? "#3d5af1",
      btnBg:     lm.bgColor    ?? ps.linksColor ?? "#3d5af1",
      btnText:   lm.textColor  ?? "#ffffff",
      popupBg:   pp.bgColor    ?? ps.bgColor ?? "#ffffff",
      popupText: pp.textColor  ?? ps.textColor ?? "#262626",
    };
    // Always apply any explicit per-field overrides on top of the resolved scheme
    const base = {
      bg:        ps.bgColor    ?? schemeBase.bg,
      text:      ps.textColor  ?? schemeBase.text,
      link:      ps.linksColor ?? schemeBase.link,
      btnBg:     lm.bgColor    ?? schemeBase.btnBg,
      btnText:   lm.textColor  ?? schemeBase.btnText,
      popupBg:   pp.bgColor    ?? schemeBase.popupBg,
      popupText: pp.textColor  ?? schemeBase.popupText,
    };
    const dark = isDarkColor(base.bg);
    return {
      ...base,
      muted:  dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
      border: dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)",
    };
  }

  function igShare(post: Post) {
    const url = post.permalink;
    const nav = navigator as Navigator & { share?: (d: { url: string; text?: string }) => Promise<void> };
    if (typeof nav.share === "function") {
      nav.share({ url, text: post.caption ?? undefined }).catch(() => {});
    } else {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank", "noopener,width=600,height=500");
    }
  }

  function igIconBadge(kind: "video" | "album"): HTMLElement {
    const badge = el("div", {
      position: "absolute", top: "8px", right: "8px", color: "#fff",
      filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))", lineHeight: "0", pointerEvents: "none",
    });
    badge.innerHTML = kind === "video"
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>`;
    return badge;
  }

  function igPlayOverlay(): HTMLElement {
    const wrap = el("div", { position: "absolute", inset: "0", display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" });
    wrap.innerHTML = `<svg width="46" height="46" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="rgba(0,0,0,0.45)"/><path d="M9.5 7.5v9l7-4.5z" fill="#fff"/></svg>`;
    return wrap;
  }

  function igMediaThumb(post: Post, ar: string, pal: IgPalette): HTMLElement {
    const box = el("div", { position: "relative", overflow: "hidden", aspectRatio: ar, background: pal.border });
    const img = el("img", { width: "100%", height: "100%", objectFit: "cover", display: "block" });
    img.src = proxyMedia(post.thumbnailUrl ?? post.mediaUrl);
    img.referrerPolicy = "no-referrer";
    img.loading = "lazy";
    box.appendChild(img);
    if (post.mediaType === "VIDEO") {
      box.appendChild(igPlayOverlay());
      box.appendChild(igIconBadge("video"));
    } else if (post.mediaType === "CAROUSEL_ALBUM") {
      box.appendChild(igIconBadge("album"));
    }
    return box;
  }

  function attachIgClick(node: HTMLElement, post: Post, account: Account | undefined, config: InstagramConfig, pal: IgPalette) {
    const action = config.post?.clickAction ?? "popup";
    if (action === "none") return;
    node.style.cursor = "pointer";
    node.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      if (action === "instagram") window.open(post.permalink, "_blank", "noopener");
      else openIgPopup(post, account, config, pal);
    });
  }

  // Call-to-action button from post.callToAction. Only http(s) URLs are honored
  // (defensive against javascript:/data: even though config is admin-authored).
  // Stops click propagation so it navigates instead of opening the post popup.
  function igCtaButton(config: InstagramConfig, pal: IgPalette, opts: { block?: boolean }): HTMLAnchorElement | null {
    const cta = config.post?.callToAction;
    if (!cta || !cta.enabled) return null;
    const url = (cta.url ?? "").trim();
    if (!/^https?:\/\//i.test(url)) return null;
    const a = el("a", {
      display: opts.block ? "block" : "inline-block", textAlign: "center",
      padding: "8px 16px", background: pal.btnBg, color: pal.btnText,
      borderRadius: "6px", fontSize: "13px", fontWeight: "600", textDecoration: "none",
    }, cta.label || "Shop Now");
    if (opts.block) { a.style.width = "100%"; a.style.boxSizing = "border-box"; }
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.addEventListener("click", (e) => e.stopPropagation());
    return a;
  }

  // Full-screen lightbox honoring popup.elements toggles; video plays with controls.
  function createPopup(post: Post, account: Account | undefined, config: InstagramConfig, pal: IgPalette, onClose?: () => void): HTMLElement {
    const pe = config.popup?.elements ?? {};
    const overlay = el("div", {
      position: "fixed", inset: "0", background: "rgba(0,0,0,0.85)", zIndex: "999999",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "20px",
    });
    function close() { overlay.remove(); document.removeEventListener("keydown", onKey); onClose?.(); }
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") close(); }
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    document.addEventListener("keydown", onKey);

    const modal = el("div", {
      background: pal.popupBg, color: pal.popupText, borderRadius: "12px", overflow: "hidden",
      maxWidth: "880px", width: "100%", display: "flex", maxHeight: "90vh", boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
    });

    const isVideo = post.mediaType === "VIDEO";
    const mediaEl = document.createElement(isVideo ? "video" : "img") as HTMLImageElement | HTMLVideoElement;
    mediaEl.src = proxyMedia(isVideo ? (post.mediaUrl ?? post.thumbnailUrl ?? "") : (post.thumbnailUrl ?? post.mediaUrl));
    (mediaEl as HTMLImageElement).referrerPolicy = "no-referrer";
    if (isVideo) {
      const v = mediaEl as HTMLVideoElement;
      v.controls = true; v.autoplay = true; v.playsInline = true;
    }
    mediaEl.style.cssText = css({ width: "55%", minWidth: "55%", objectFit: isVideo ? "contain" : "cover", maxHeight: "85vh", background: "#000" });

    const info = el("div", { flex: "1", padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" });

    if (pe.user !== false && account) {
      const user = el("div", { display: "flex", alignItems: "center", gap: "10px", borderBottom: `1px solid ${pal.popupText}22`, paddingBottom: "12px" });
      if (account.profilePicUrl) {
        const pic = el("img", { width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover" });
        pic.src = proxyMedia(account.profilePicUrl); pic.referrerPolicy = "no-referrer";
        pic.onerror = () => pic.replaceWith(avatarInitial(account.username, 40, pal.link));
        user.appendChild(pic);
      } else {
        user.appendChild(avatarInitial(account.username, 40, pal.link));
      }
      const uw = el("div", { display: "flex", flexDirection: "column" });
      uw.appendChild(el("span", { fontWeight: "600", fontSize: "14px" }, `@${account.username}`));
      if (account.displayName) uw.appendChild(el("span", { fontSize: "12px", opacity: "0.6" }, account.displayName));
      user.appendChild(uw);
      if (pe.followButton !== false) {
        const f = el("a", { marginLeft: "auto", padding: "6px 14px", background: pal.btnBg, color: pal.btnText, borderRadius: "6px", fontSize: "12px", fontWeight: "600", textDecoration: "none" }, "Follow");
        f.href = `https://instagram.com/${account.username}`; f.target = "_blank"; f.rel = "noopener noreferrer";
        user.appendChild(f);
      }
      info.appendChild(user);
    }

    if (pe.text !== false && post.caption) {
      const maxLen = 280;
      const full = post.caption;
      const showReadMore = (config.style as any)?.showReadMore !== false;
      const needsTruncate = showReadMore && full.length > maxLen;
      const p = el("p", { fontSize: "14px", lineHeight: "1.5", margin: "0", whiteSpace: "pre-wrap", color: pal.popupText });
      p.textContent = needsTruncate ? full.slice(0, maxLen).trimEnd() + "… " : full;
      info.appendChild(p);
      if (needsTruncate) {
        const more = el("button", {
          background: "transparent", border: "none", color: pal.link, cursor: "pointer",
          fontSize: "13px", fontWeight: "600", padding: "0", textAlign: "left",
        }, "Read more");
        let expanded = false;
        more.addEventListener("click", () => {
          expanded = !expanded;
          p.textContent = expanded ? full + " " : full.slice(0, maxLen).trimEnd() + "… ";
          more.textContent = expanded ? "Show less" : "Read more";
        });
        info.appendChild(more);
      }
    }

    const stat = el("div", { display: "flex", gap: "16px", fontSize: "13px", opacity: "0.8", flexWrap: "wrap" });
    if (pe.likesCount !== false && post.likeCount != null) stat.appendChild(el("span", {}, `♥ ${post.likeCount.toLocaleString()}`));
    if (pe.comments !== false && post.commentsCount != null) stat.appendChild(el("span", {}, `💬 ${post.commentsCount.toLocaleString()}`));
    if (stat.childElementCount > 0) info.appendChild(stat);

    if (pe.date !== false) {
      info.appendChild(el("div", { fontSize: "12px", opacity: "0.55" }, formatDate(post.timestamp)));
    }

    const actions = el("div", { display: "flex", gap: "8px", marginTop: "auto", paddingTop: "12px", flexWrap: "wrap" });
    if (pe.instagramLink !== false) {
      const igLink = el("a", { display: "inline-block", padding: "8px 16px", background: pal.btnBg, color: pal.btnText, borderRadius: "6px", fontSize: "13px", fontWeight: "600", textDecoration: "none" }, "View on Instagram");
      igLink.href = post.permalink; igLink.target = "_blank"; igLink.rel = "noopener noreferrer";
      actions.appendChild(igLink);
    }
    if (pe.share !== false) {
      const sh = el("button", { padding: "8px 16px", background: "transparent", color: pal.link, border: `1px solid ${pal.link}`, borderRadius: "6px", fontSize: "13px", fontWeight: "600", cursor: "pointer" }, "Share");
      sh.addEventListener("click", () => igShare(post));
      actions.appendChild(sh);
    }
    const popupCta = igCtaButton(config, pal, {});
    if (popupCta) actions.appendChild(popupCta);
    if (actions.childElementCount > 0) info.appendChild(actions);

    const closeBtn = el("button", { position: "absolute", top: "16px", right: "20px", background: "transparent", border: "none", color: "#fff", fontSize: "22px", cursor: "pointer", zIndex: "1" }, "✕");
    closeBtn.addEventListener("click", close);
    overlay.appendChild(closeBtn);

    modal.appendChild(mediaEl);
    modal.appendChild(info);
    overlay.appendChild(modal);
    return overlay;
  }

  // Open the lightbox in its own body-level Shadow DOM portal so the fixed
  // overlay sits above the page (no transformed-ancestor clipping) while staying
  // style-isolated. Custom CSS is mirrored in so popup tweaks work without leaking.
  function openIgPopup(post: Post, account: Account | undefined, config: InstagramConfig, pal: IgPalette) {
    const host = document.createElement("div");
    host.className = "instawidget-popup-host";
    const proot = host.attachShadow({ mode: "open" });
    const cc = config.style?.customCss;
    if (cc && cc.trim()) {
      const s = document.createElement("style");
      s.textContent = cc;
      proot.appendChild(s);
    }
    proot.appendChild(createPopup(post, account, config, pal, () => host.remove()));
    document.body.appendChild(host);
  }

  function buildIgHeader(account: Account, h: InstagramConfig["header"], pal: IgPalette): HTMLElement {
    const header = h ?? {};
    const bar = el("div", { display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px", flexWrap: "wrap", color: pal.text });
    if (header.showAvatar !== false) {
      if (account.profilePicUrl) {
        const pic = el("img", { width: "64px", height: "64px", borderRadius: "50%", objectFit: "cover", flex: "0 0 auto" });
        pic.src = proxyMedia(account.profilePicUrl); pic.referrerPolicy = "no-referrer";
        pic.onerror = () => pic.replaceWith(avatarInitial(account.displayName ?? account.username, 64, pal.link));
        bar.appendChild(pic);
      } else {
        bar.appendChild(avatarInitial(account.displayName ?? account.username, 64, pal.link));
      }
    }
    const col = el("div", { display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1" });
    const nameRow = el("div", { display: "flex", alignItems: "baseline", gap: "8px", flexWrap: "wrap" });
    if (header.showName !== false) {
      nameRow.appendChild(el("span", { fontSize: "17px", fontWeight: "700", lineHeight: "1.2" }, header.title || account.displayName || account.username));
    }
    if (header.showUsername !== false) {
      nameRow.appendChild(el("span", { fontSize: "14px", color: pal.muted }, `@${account.username}`));
    }
    if (nameRow.childElementCount > 0) col.appendChild(nameRow);

    const stats = el("div", { display: "flex", gap: "18px", fontSize: "13px", color: pal.text, flexWrap: "wrap" });
    const stat = (n: number, label: string) => {
      const s = el("span", {});
      s.appendChild(el("strong", { fontWeight: "700" }, n.toLocaleString()));
      s.appendChild(document.createTextNode(` ${label}`));
      return s;
    };
    if (header.showPostCount !== false && account.postCount != null) stats.appendChild(stat(account.postCount, "posts"));
    if (header.showFollowerCount !== false && account.followerCount != null) stats.appendChild(stat(account.followerCount, "followers"));
    if (header.showFollowingCount !== false && account.followingCount != null) stats.appendChild(stat(account.followingCount, "following"));
    if (stats.childElementCount > 0) col.appendChild(stats);
    bar.appendChild(col);

    if (header.showFollowButton !== false) {
      const f = el("a", { display: "inline-flex", alignItems: "center", padding: "8px 18px", background: pal.btnBg, color: pal.btnText, borderRadius: "8px", fontSize: "13px", fontWeight: "600", textDecoration: "none", marginLeft: "auto", flex: "0 0 auto" }, "Follow");
      f.href = `https://instagram.com/${account.username}`; f.target = "_blank"; f.rel = "noopener noreferrer";
      bar.appendChild(f);
    }
    return bar;
  }

  // Style 1: plain thumbnail with a dark hover overlay of toggleable elements.
  function igCardStyle1(post: Post, account: Account | undefined, config: InstagramConfig, pal: IgPalette, ar: string): HTMLElement {
    const cell = igMediaThumb(post, ar, pal);
    const els = config.post?.elements ?? {};
    const overlay = el("div", {
      position: "absolute", inset: "0", background: "rgba(0,0,0,0.45)", opacity: "0",
      transition: "opacity 0.2s", display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: "6px", color: "#fff", fontSize: "13px", fontWeight: "600", padding: "10px", textAlign: "center",
    });
    const counts = el("div", { display: "flex", gap: "14px" });
    if (els.likesCount !== false && post.likeCount != null) counts.appendChild(el("span", {}, `♥ ${post.likeCount.toLocaleString()}`));
    if (els.commentsCount !== false && post.commentsCount != null) counts.appendChild(el("span", {}, `💬 ${post.commentsCount.toLocaleString()}`));
    if (counts.childElementCount > 0) overlay.appendChild(counts);
    if (els.text !== false && post.caption) {
      const snippet = post.caption.length > 90 ? post.caption.slice(0, 90).trimEnd() + "…" : post.caption;
      overlay.appendChild(el("div", { fontSize: "12px", fontWeight: "400", lineHeight: "1.4", maxHeight: "4.2em", overflow: "hidden" }, snippet));
    }
    const sub = el("div", { display: "flex", gap: "10px", alignItems: "center", fontSize: "11px", fontWeight: "400", opacity: "0.9" });
    const handle = post.username ?? account?.username;
    if (els.user !== false && handle) sub.appendChild(el("span", {}, `@${handle}`));
    if (els.date !== false) sub.appendChild(el("span", {}, formatDate(post.timestamp)));
    if (sub.childElementCount > 0) overlay.appendChild(sub);
    const acts = el("div", { display: "flex", gap: "14px", marginTop: "2px", fontSize: "16px", lineHeight: "1" });
    if (els.instagramLink !== false) {
      const a = el("a", { color: "#fff", textDecoration: "none" }, "↗");
      a.href = post.permalink; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = "View on Instagram";
      acts.appendChild(a);
    }
    if (els.share !== false) {
      const s = el("button", { background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: "15px", padding: "0", lineHeight: "1" }, "↪");
      s.title = "Share";
      s.addEventListener("click", (e) => { e.stopPropagation(); igShare(post); });
      acts.appendChild(s);
    }
    if (acts.childElementCount > 0) overlay.appendChild(acts);
    const cta1 = igCtaButton(config, pal, {});
    if (cta1) overlay.appendChild(cta1);
    cell.appendChild(overlay);
    cell.addEventListener("mouseenter", () => (overlay.style.opacity = "1"));
    cell.addEventListener("mouseleave", () => (overlay.style.opacity = "0"));
    attachIgClick(cell, post, account, config, pal);
    return cell;
  }

  // Style 2: thumbnail with an inline info card below (avatar, caption, metadata).
  function igCardStyle2(post: Post, account: Account | undefined, config: InstagramConfig, pal: IgPalette, ar: string): HTMLElement {
    const els = config.post?.elements ?? {};
    const wrap = el("div", {
      background: pal.bg, color: pal.text, border: `1px solid ${pal.border}`, borderRadius: "10px",
      overflow: "hidden", display: "flex", flexDirection: "column",
    });
    wrap.appendChild(igMediaThumb(post, ar, pal));
    const body = el("div", { padding: "12px", display: "flex", flexDirection: "column", gap: "8px" });

    const handle = post.username ?? account?.username;
    if (els.user !== false && handle) {
      const head = el("div", { display: "flex", alignItems: "center", gap: "8px" });
      if (account?.profilePicUrl) {
        const pic = el("img", { width: "28px", height: "28px", borderRadius: "50%", objectFit: "cover" });
        pic.src = proxyMedia(account.profilePicUrl); pic.referrerPolicy = "no-referrer";
        pic.onerror = () => pic.replaceWith(avatarInitial(handle, 28, pal.link));
        head.appendChild(pic);
      } else {
        head.appendChild(avatarInitial(handle, 28, pal.link));
      }
      head.appendChild(el("span", { fontWeight: "600", fontSize: "13px" }, `@${handle}`));
      body.appendChild(head);
    }

    if (els.text !== false && post.caption) {
      const cap = post.caption.length > 140 ? post.caption.slice(0, 140).trimEnd() + "…" : post.caption;
      body.appendChild(el("p", { margin: "0", fontSize: "13px", lineHeight: "1.5", color: pal.text, whiteSpace: "pre-wrap" }, cap));
    }

    const meta = el("div", { display: "flex", gap: "14px", alignItems: "center", fontSize: "12px", color: pal.muted, flexWrap: "wrap" });
    if (els.likesCount !== false && post.likeCount != null) meta.appendChild(el("span", {}, `♥ ${post.likeCount.toLocaleString()}`));
    if (els.commentsCount !== false && post.commentsCount != null) meta.appendChild(el("span", {}, `💬 ${post.commentsCount.toLocaleString()}`));
    if (els.date !== false) meta.appendChild(el("span", {}, formatDate(post.timestamp)));
    if (els.instagramLink !== false) {
      const a = el("a", { color: pal.link, textDecoration: "none", fontWeight: "600", marginLeft: "auto" }, "View");
      a.href = post.permalink; a.target = "_blank"; a.rel = "noopener noreferrer";
      meta.appendChild(a);
    }
    if (els.share !== false) {
      const s = el("button", { background: "transparent", border: "none", color: pal.link, cursor: "pointer", fontSize: "12px", fontWeight: "600", padding: "0" }, "Share");
      s.addEventListener("click", (e) => { e.stopPropagation(); igShare(post); });
      meta.appendChild(s);
    }
    if (meta.childElementCount > 0) body.appendChild(meta);

    const cta2 = igCtaButton(config, pal, { block: true });
    if (cta2) body.appendChild(cta2);

    wrap.appendChild(body);
    attachIgClick(wrap, post, account, config, pal);
    return wrap;
  }

  function renderIgGrid(
    el2: HTMLElement,
    posts: Post[],
    buildCell: (p: Post) => HTMLElement,
    dims: { cols: number; rows: number; gap: string; width: string },
    layout: NonNullable<InstagramConfig["layout"]>
  ): (more: Post[]) => void {
    const { cols, gap, width } = dims;
    const grid = el("div", { display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap, width });

    // The active mobile breakpoint (max-width, smallest match wins) overrides the
    // column count for layout. Row count drives the Load More page size elsewhere.
    const bps = (layout.mobileBreakpoints ?? [])
      .filter((b) => b && b.breakpoint)
      .slice()
      .sort((a, b) => (a.breakpoint ?? 0) - (b.breakpoint ?? 0));
    const applyCols = () => {
      let c = cols;
      for (const b of bps) {
        if (window.innerWidth <= (b.breakpoint ?? 0)) { c = b.columns ?? cols; break; }
      }
      grid.style.gridTemplateColumns = `repeat(${c}, minmax(0, 1fr))`;
    };
    applyCols();
    if (bps.length > 0) window.addEventListener("resize", applyCols);

    for (const p of posts) grid.appendChild(buildCell(p));
    el2.appendChild(grid);

    // Appender used by Load More to add the next page of posts to the grid.
    return (more: Post[]) => { for (const p of more) grid.appendChild(buildCell(p)); };
  }

  function renderIgSlider(
    el2: HTMLElement,
    posts: Post[],
    buildCell: (p: Post) => HTMLElement,
    layout: NonNullable<InstagramConfig["layout"]>,
    gap: string,
    width: string,
    cols: number,
    pal: IgPalette
  ): (more: Post[]) => void {
    const ss = layout.sliderSettings ?? {};
    const wrap = el("div", { position: "relative", width });
    const track = el("div", {
      display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory",
      scrollBehavior: "smooth", paddingBottom: "8px",
    });
    const basis = `calc((100% - (${cols} - 1) * ${gap}) / ${cols})`;
    const addCell = (p: Post) => {
      const cell = buildCell(p);
      cell.style.cssText += css({ flex: `0 0 ${basis}`, minWidth: basis, scrollSnapAlign: "start" });
      track.appendChild(cell);
    };
    for (const p of posts) addCell(p);
    wrap.appendChild(track);

    const step = () => track.clientWidth * 0.9;
    let arrowsAdded = false;
    // Arrows appear once there are more cells than visible columns — including
    // later, when Load More appends enough posts to overflow a short first page.
    const ensureArrows = () => {
      if (arrowsAdded || ss.arrows === false || track.children.length <= cols) return;
      arrowsAdded = true;
      const aStyle = ss.arrowStyle ?? "solid";
      const pos = ss.arrowPosition ?? "inside";
      // "outside" reserves a horizontal gutter on the wrapper so the arrows sit
      // beside the track without overflowing (which would clip in overflow-hidden hosts).
      const offset = pos === "outside" ? "4px" : pos === "edge" ? "-4px" : "6px";
      if (pos === "outside") {
        wrap.style.boxSizing = "border-box";
        wrap.style.paddingLeft = "46px";
        wrap.style.paddingRight = "46px";
      }
      const opacity = ss.arrowOpacity == null ? 1 : Math.max(0, Math.min(100, ss.arrowOpacity)) / 100;
      const mk = (label: string, dir: number, side: "left" | "right") => {
        const s: Record<string, string> = {
          position: "absolute", top: "50%", [side]: offset, transform: "translateY(-50%)",
          width: "38px", height: "38px", borderRadius: "50%", cursor: "pointer",
          fontSize: "18px", lineHeight: "1", zIndex: "2", opacity: String(opacity),
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "opacity 0.2s, transform 0.2s",
        };
        if (aStyle === "glass") {
          Object.assign(s, {
            background: "rgba(255,255,255,0.18)", color: "#fff",
            border: "1px solid rgba(255,255,255,0.4)", backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)", boxShadow: "0 2px 10px rgba(0,0,0,0.18)",
          });
        } else if (aStyle === "minimal") {
          Object.assign(s, {
            background: "transparent", color: pal.text, border: "none",
            boxShadow: "none", fontSize: "26px", fontWeight: "700",
          });
        } else {
          Object.assign(s, {
            background: pal.btnBg, color: pal.btnText, border: "none",
            boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
          });
        }
        const b = el("button", s, label);
        b.addEventListener("click", () => track.scrollBy({ left: dir * step(), behavior: "smooth" }));
        return b;
      };
      const shape = ss.arrowShape ?? "chevron";
      const glyphs = shape === "arrow" ? ["\u2190", "\u2192"] : shape === "triangle" ? ["\u25C0", "\u25B6"] : ["\u2039", "\u203A"];
      wrap.appendChild(mk(glyphs[0], -1, "left"));
      wrap.appendChild(mk(glyphs[1], 1, "right"));
    };
    ensureArrows();
    el2.appendChild(wrap);

    if (ss.autoplay) {
      const interval = Math.max(1500, ss.autoplayInterval ?? 3000);
      setInterval(() => {
        const max = track.scrollWidth - track.clientWidth;
        if (track.scrollLeft >= max - 4) {
          if (ss.loop !== false) track.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          track.scrollBy({ left: step(), behavior: "smooth" });
        }
      }, interval);
    }

    // Appender used by Load More to add the next page of posts to the slider track.
    return (more: Post[]) => { for (const p of more) addCell(p); ensureArrows(); };
  }

  function injectIgCustomCss(el2: HTMLElement, config: InstagramConfig) {
    const customCss = config.style?.customCss;
    if (customCss && customCss.trim()) {
      const style = document.createElement("style");
      style.textContent = customCss;
      el2.appendChild(style); // scoped to the widget container, not document.head
    }
  }

  // Columns × rows for the viewport's active mobile breakpoint (smallest match
  // wins). Used as the Load More page size so each fetch fills whole rows.
  function igActiveDims(layout: NonNullable<InstagramConfig["layout"]>): { c: number; r: number } {
    const baseC = Math.max(1, layout.columns ?? 3);
    const baseR = Math.max(1, layout.rows ?? 2);
    const bps = (layout.mobileBreakpoints ?? [])
      .filter((b) => b && b.breakpoint)
      .slice()
      .sort((a, b) => (a.breakpoint ?? 0) - (b.breakpoint ?? 0));
    let c = baseC, r = baseR;
    for (const b of bps) {
      if (window.innerWidth <= (b.breakpoint ?? 0)) { c = b.columns ?? baseC; r = b.rows ?? baseR; break; }
    }
    return { c, r };
  }

  function igPageSize(layout: NonNullable<InstagramConfig["layout"]>): number {
    const { c, r } = igActiveDims(layout);
    return Math.min(50, Math.max(1, c * r));
  }

  // Load More: fetch the next page from the API and append it. The button only
  // appears while the server reports more posts, and removes itself when drained.
  function setupIgLoadMore(
    el2: HTMLElement,
    pal: IgPalette,
    initialHasMore: boolean,
    loadMore: () => Promise<boolean>,
    enabled: boolean
  ) {
    if (!enabled || !initialHasMore) return;
    const btn = el("button", {
      display: "block", margin: "16px auto 0", padding: "10px 28px", background: pal.btnBg, color: pal.btnText,
      border: "none", borderRadius: "6px", fontSize: "14px", fontWeight: "600", cursor: "pointer",
    }, "Load more");
    let busy = false;
    btn.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      btn.textContent = "Loading…";
      btn.style.opacity = "0.7";
      btn.style.cursor = "default";
      let more = false;
      try { more = await loadMore(); } catch { more = false; }
      busy = false;
      if (more) {
        btn.textContent = "Load more";
        btn.style.opacity = "1";
        btn.style.cursor = "pointer";
      } else {
        btn.remove();
      }
    });
    el2.appendChild(btn);
  }

  function renderInstagram(el2: HTMLElement, feed: Feed, widgetId: string) {
    const account = feed.meta.account ?? undefined;
    const config: InstagramConfig = feed.config ?? {};
    const layout = config.layout ?? {};
    const postCfg = config.post ?? {};
    const headerCfg = config.header ?? {};
    const pal = resolveIgPalette(config);
    const cardStyle = postCfg.style === 2 ? 2 : 1;

    el2.style.background = pal.bg;
    el2.style.color = pal.text;
    el2.style.boxSizing = "border-box";

    if (headerCfg.show !== false && account) {
      el2.appendChild(buildIgHeader(account, headerCfg, pal));
    }

    if (layout.feedTitle) {
      el2.appendChild(el("h2", { margin: "0 0 12px 0", fontSize: "18px", fontWeight: "600", color: pal.text }, layout.feedTitle));
    }

    // The server already applies keyword filters + the maxPosts cap and paginates
    // within that capped set, so the client just renders what it receives.
    let loaded = (feed.items as Post[]) ?? [];

    if (loaded.length === 0) {
      el2.appendChild(el("div", { textAlign: "center", padding: "40px", color: pal.muted, fontSize: "14px" }, "No posts to display."));
      injectIgCustomCss(el2, config);
      return;
    }

    const cols = Math.max(1, layout.columns ?? 3);
    const rows = Math.max(1, layout.rows ?? 2);
    const gap = layout.gap ?? "4px";
    const width = layout.width ?? "100%";
    const ar = postCfg.aspectRatio === "4:5" ? "4/5" : "1/1";

    const buildCell = (post: Post) =>
      cardStyle === 2
        ? igCardStyle2(post, account, config, pal, ar)
        : igCardStyle1(post, account, config, pal, ar);

    const appendCells =
      layout.type === "slider"
        ? renderIgSlider(el2, loaded, buildCell, layout, gap, width, cols, pal)
        : renderIgGrid(el2, loaded, buildCell, { cols, rows, gap, width }, layout);

    // Load More pulls the next page straight from the API (offset = how many we
    // already hold) and appends it — works for both the grid and the slider.
    setupIgLoadMore(el2, pal, feed.hasMore === true, async () => {
      const next = await fetchFeed(widgetId, { offset: loaded.length, limit: igPageSize(layout) });
      const items = (next.items as Post[]) ?? [];
      loaded = loaded.concat(items);
      appendCells(items);
      return next.hasMore === true;
    }, config.style?.loadMoreButton?.enabled !== false);

    injectIgCustomCss(el2, config);
  }

  // ---------------------------------------------- google reviews render ----
  function sortReviews(reviews: Review[], sorting: GoogleConfig["sorting"]): Review[] {
    const arr = reviews.slice();
    switch (sorting) {
      case "newest":
        return arr.sort((a, b) => (new Date(b.publishTime ?? 0).getTime()) - (new Date(a.publishTime ?? 0).getTime()));
      case "highest":
        return arr.sort((a, b) => b.rating - a.rating);
      case "lowest":
        return arr.sort((a, b) => a.rating - b.rating);
      default:
        return arr; // "relevant" — preserve API order
    }
  }

  function reviewCard(r: Review, gcfg: GoogleConfig, place: Place | null): HTMLElement {
    const style = gcfg.style ?? {};
    const card = gcfg.card ?? {};
    const elements = card.elements ?? {};
    const dark = style.colorScheme === "dark";
    const bg = style.bgColor ?? (dark ? "#1f1f1f" : "#ffffff");
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#1a1a1a");
    const starColor = style.starColor ?? "#fbbc04";
    const accent = style.accentColor ?? "#4285F4";
    const muted = dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.35)";

    const wrap = el("div", {
      background: bg,
      color: fg,
      border: card.border === false ? "none" : `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
      borderRadius: "12px",
      padding: "16px",
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      boxShadow: card.border === false ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
    });

    // header row: avatar + name/date ... google logo
    const top = el("div", { display: "flex", alignItems: "center", gap: "10px" });
    if (elements.authorPhoto !== false) {
      if (r.authorPhotoUrl) {
        const img = el("img", { width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover", flex: "0 0 auto" });
        img.src = r.authorPhotoUrl;
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { img.replaceWith(avatarInitial(r.authorName, 40, accent)); };
        top.appendChild(img);
      } else {
        top.appendChild(avatarInitial(r.authorName, 40, accent));
      }
    }
    const nameWrap = el("div", { display: "flex", flexDirection: "column", minWidth: "0", flex: "1" });
    if (elements.authorName !== false) {
      nameWrap.appendChild(el("span", { fontWeight: "600", fontSize: "14px", lineHeight: "1.2", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, r.authorName));
    }
    if (elements.date !== false && r.relativeTime) {
      nameWrap.appendChild(el("span", { fontSize: "12px", color: muted, marginTop: "2px" }, r.relativeTime));
    }
    top.appendChild(nameWrap);
    if (elements.googleLogo !== false) {
      if (place?.googleMapsUri) {
        const a = el("a", { display: "inline-flex", textDecoration: "none", flex: "0 0 auto" });
        a.href = place.googleMapsUri;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.appendChild(googleG(22));
        top.appendChild(a);
      } else {
        top.appendChild(googleG(22));
      }
    }
    wrap.appendChild(top);

    if (elements.stars !== false) {
      wrap.appendChild(starBar(r.rating, "16px", starColor, dark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"));
    }

    if (elements.reviewText !== false && r.text) {
      const maxLen = card.textMaxLength ?? 240;
      const full = r.text;
      const needsTruncate = full.length > maxLen;
      const p = el("p", { fontSize: "14px", lineHeight: "1.55", margin: "0", whiteSpace: "pre-wrap", color: fg });
      p.textContent = needsTruncate ? full.slice(0, maxLen).trimEnd() + "… " : full;
      wrap.appendChild(p);
      if (needsTruncate) {
        const more = el("button", {
          background: "transparent", border: "none", color: accent, cursor: "pointer",
          fontSize: "13px", fontWeight: "600", padding: "0", textAlign: "left", alignSelf: "flex-start",
        }, "Read more");
        let expanded = false;
        more.addEventListener("click", () => {
          expanded = !expanded;
          p.textContent = expanded ? full + " " : full.slice(0, maxLen).trimEnd() + "… ";
          more.textContent = expanded ? "Show less" : "Read more";
        });
        wrap.appendChild(more);
      }
    }

    return wrap;
  }

  function reviewsHeader(place: Place, gcfg: GoogleConfig): HTMLElement {
    const header = gcfg.header ?? {};
    const style = gcfg.style ?? {};
    const dark = style.colorScheme === "dark";
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#1a1a1a");
    const starColor = style.starColor ?? "#fbbc04";
    const accent = style.accentColor ?? "#4285F4";
    const muted = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";

    const bar = el("div", {
      display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap",
      marginBottom: "16px", color: fg,
    });

    bar.appendChild(googleG(32));

    const left = el("div", { display: "flex", flexDirection: "column", gap: "2px" });
    left.appendChild(el("span", { fontSize: "15px", fontWeight: "600", lineHeight: "1.2" }, header.title || place.name));
    const ratingRow = el("div", { display: "flex", alignItems: "center", gap: "8px" });
    if (header.showOverallRating !== false && place.rating != null) {
      ratingRow.appendChild(el("span", { fontSize: "22px", fontWeight: "700", color: dark ? "#fde293" : "#e8a200", lineHeight: "1" }, place.rating.toFixed(1)));
      ratingRow.appendChild(starBar(place.rating, "18px", starColor, dark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"));
    }
    if (header.showReviewCount !== false && place.userRatingsTotal != null) {
      ratingRow.appendChild(el("span", { fontSize: "13px", color: muted }, `(${place.userRatingsTotal.toLocaleString()})`));
    }
    left.appendChild(ratingRow);
    bar.appendChild(left);

    const actions = el("div", { display: "flex", gap: "8px", marginLeft: "auto", flexWrap: "wrap" });
    if (header.showWriteReview !== false && place.writeReviewUri) {
      const a = el("a", {
        display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px",
        background: accent, color: "#fff", borderRadius: "8px", fontSize: "13px",
        fontWeight: "600", textDecoration: "none",
      }, "Write a review");
      a.href = place.writeReviewUri;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      actions.appendChild(a);
    }
    if (header.showViewOnGoogle !== false && place.googleMapsUri) {
      const a = el("a", {
        display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px",
        background: "transparent", color: accent, border: `1px solid ${accent}`,
        borderRadius: "8px", fontSize: "13px", fontWeight: "600", textDecoration: "none",
      }, "View on Google");
      a.href = place.googleMapsUri;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      actions.appendChild(a);
    }
    if (actions.childElementCount > 0) bar.appendChild(actions);

    return bar;
  }

  function renderBadge(el2: HTMLElement, place: Place, gcfg: GoogleConfig) {
    const style = gcfg.style ?? {};
    const dark = style.colorScheme === "dark";
    const bg = style.bgColor ?? (dark ? "#1f1f1f" : "#ffffff");
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#1a1a1a");
    const starColor = style.starColor ?? "#fbbc04";
    const muted = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";

    const badge = el("div", {
      display: "inline-flex", alignItems: "center", gap: "12px", padding: "12px 18px",
      background: bg, color: fg, border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
      borderRadius: "14px", boxShadow: "0 2px 8px rgba(0,0,0,0.08)", textDecoration: "none",
    });
    badge.appendChild(googleG(34));
    const col = el("div", { display: "flex", flexDirection: "column", gap: "2px" });
    col.appendChild(el("span", { fontSize: "13px", fontWeight: "600" }, gcfg.header?.title || place.name));
    const row = el("div", { display: "flex", alignItems: "center", gap: "8px" });
    if (place.rating != null) {
      row.appendChild(el("span", { fontSize: "18px", fontWeight: "700", color: dark ? "#fde293" : "#e8a200", lineHeight: "1" }, place.rating.toFixed(1)));
      row.appendChild(starBar(place.rating, "15px", starColor, dark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"));
    }
    if (place.userRatingsTotal != null) {
      row.appendChild(el("span", { fontSize: "12px", color: muted }, `${place.userRatingsTotal.toLocaleString()} reviews`));
    }
    col.appendChild(row);
    badge.appendChild(col);

    if (place.googleMapsUri) {
      const link = badge as unknown as HTMLAnchorElement;
      link.style.cursor = "pointer";
      badge.addEventListener("click", () => window.open(place.googleMapsUri!, "_blank", "noopener"));
    }
    el2.appendChild(badge);
  }

  function renderGoogleReviews(el2: HTMLElement, feed: Feed) {
    const gcfg: GoogleConfig = feed.config?.google ?? {};
    const place = feed.meta.place ?? null;
    const layout = gcfg.layout ?? {};
    const style = gcfg.style ?? {};
    const dark = style.colorScheme === "dark";

    if (!place) {
      el2.appendChild(el("div", { textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" }, "No Google place connected yet."));
      return;
    }

    // badge layout is a compact summary only
    if (layout.type === "badge") {
      renderBadge(el2, place, gcfg);
      if (style.customCss) { const s = document.createElement("style"); s.textContent = style.customCss; document.head.appendChild(s); }
      return;
    }

    if (gcfg.header?.show !== false) {
      el2.appendChild(reviewsHeader(place, gcfg));
    }

    let reviews = (feed.items as Review[]).slice();
    const minRating = gcfg.filters?.minRating ?? 0;
    if (minRating > 0) reviews = reviews.filter((r) => r.rating >= minRating);
    reviews = sortReviews(reviews, gcfg.sorting);
    const max = layout.maxReviews ?? 6;
    if (max > 0) reviews = reviews.slice(0, max);

    if (reviews.length === 0) {
      el2.appendChild(el("div", { textAlign: "center", padding: "24px", color: dark ? "rgba(255,255,255,0.5)" : "#999", fontSize: "14px" }, "No reviews to display."));
      return;
    }

    const gap = layout.gap ?? "16px";

    if (layout.type === "carousel") {
      const track = el("div", {
        display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory",
        paddingBottom: "8px", scrollBehavior: "smooth",
      });
      for (const r of reviews) {
        const card = reviewCard(r, gcfg, place);
        card.style.cssText += css({ flex: "0 0 320px", maxWidth: "320px", scrollSnapAlign: "start" });
        track.appendChild(card);
      }
      el2.appendChild(track);

      if (layout.sliderSettings?.arrows !== false && reviews.length > 1) {
        const nav = el("div", { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "10px" });
        const mk = (label: string, dir: number) => {
          const accent = style.accentColor ?? "#4285F4";
          const b = el("button", {
            width: "34px", height: "34px", borderRadius: "50%", border: `1px solid ${accent}`,
            background: "transparent", color: accent, cursor: "pointer", fontSize: "16px", lineHeight: "1",
          }, label);
          b.addEventListener("click", () => track.scrollBy({ left: dir * 340, behavior: "smooth" }));
          return b;
        };
        nav.appendChild(mk("‹", -1));
        nav.appendChild(mk("›", 1));
        el2.appendChild(nav);
      }
    } else if (layout.type === "list") {
      const list = el("div", { display: "flex", flexDirection: "column", gap, width: layout.width ?? "100%" });
      for (const r of reviews) list.appendChild(reviewCard(r, gcfg, place));
      el2.appendChild(list);
    } else {
      // grid (default)
      const cols = Math.max(1, layout.columns ?? 3);
      const grid = el("div", {
        display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gap, width: layout.width ?? "100%",
      });
      for (const r of reviews) grid.appendChild(reviewCard(r, gcfg, place));
      el2.appendChild(grid);
    }

    if (style.customCss) {
      const s = document.createElement("style");
      s.textContent = style.customCss;
      document.head.appendChild(s);
    }
  }

  // -------------------------------------------------- linkedin rendering ----
  function linkedinLogo(size: number): HTMLElement {
    const span = el("span", { display: "inline-flex", flex: "0 0 auto", lineHeight: "0" });
    span.innerHTML =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">` +
      `<rect width="24" height="24" rx="4" fill="#0a66c2"/>` +
      `<path fill="#fff" d="M7.2 9.6H4.8V19h2.4V9.6zM6 8.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zM19.2 19h-2.4v-4.6c0-1.1-.4-1.8-1.4-1.8-.8 0-1.2.5-1.4 1-.1.2-.1.5-.1.7V19H11.5s.03-7.6 0-9.4h2.4v1.3c.3-.5.9-1.2 2.2-1.2 1.6 0 2.9 1 2.9 3.3V19z"/>` +
      `</svg>`;
    return span;
  }

  function linkedinPostCard(p: LinkedinPostItem, lcfg: LinkedinConfig, company: LinkedinCompanyMeta | null): HTMLElement {
    const style = lcfg.style ?? {};
    const post = lcfg.post ?? {};
    const elements = post.elements ?? {};
    const dark = style.colorScheme === "dark";
    const bg = style.bgColor ?? (dark ? "#1f1f1f" : "#ffffff");
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#1a1a1a");
    const accent = style.accentColor ?? "#0a66c2";
    const borderColor = style.borderColor ?? (dark ? "rgba(255,255,255,0.12)" : "#e0e0e0");
    const muted = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";

    const clickable = post.clickAction !== "none" && !!p.postUrl;
    const wrap = el("div", {
      background: bg, color: fg, border: `1px solid ${borderColor}`,
      borderRadius: "12px", padding: "16px", boxSizing: "border-box",
      display: "flex", flexDirection: "column", gap: "10px",
      cursor: clickable ? "pointer" : "default",
    });
    if (clickable) {
      wrap.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).closest("a,button")) return;
        window.open(p.postUrl!, "_blank", "noopener");
      });
    }

    const top = el("div", { display: "flex", alignItems: "center", gap: "10px" });
    const authorName = p.authorName ?? company?.name ?? "";
    if (elements.authorAvatar !== false) {
      const avatarUrl = p.authorAvatarUrl ?? company?.logoUrl ?? null;
      if (avatarUrl) {
        const img = el("img", { width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover", flex: "0 0 auto" });
        img.src = avatarUrl;
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { img.replaceWith(avatarInitial(authorName || "?", 40, accent)); };
        top.appendChild(img);
      } else {
        top.appendChild(avatarInitial(authorName || "?", 40, accent));
      }
    }
    const nameWrap = el("div", { display: "flex", flexDirection: "column", minWidth: "0", flex: "1" });
    if (elements.authorName !== false && authorName) {
      nameWrap.appendChild(el("span", { fontWeight: "600", fontSize: "14px", lineHeight: "1.2", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, authorName));
    }
    if (elements.date !== false && p.relativeTime) {
      nameWrap.appendChild(el("span", { fontSize: "12px", color: muted, marginTop: "2px" }, p.relativeTime));
    }
    top.appendChild(nameWrap);
    if (elements.linkedinLogo !== false) top.appendChild(linkedinLogo(22));
    wrap.appendChild(top);

    if (elements.text !== false && p.text) {
      const maxLen = post.textMaxLength ?? 280;
      const full = p.text;
      const needsTruncate = full.length > maxLen;
      const para = el("p", { fontSize: "14px", lineHeight: "1.55", margin: "0", whiteSpace: "pre-wrap", color: fg });
      para.textContent = needsTruncate ? full.slice(0, maxLen).trimEnd() + "… " : full;
      wrap.appendChild(para);
      if (needsTruncate) {
        const more = el("button", {
          background: "transparent", border: "none", color: accent, cursor: "pointer",
          fontSize: "13px", fontWeight: "600", padding: "0", textAlign: "left", alignSelf: "flex-start",
        }, "Read more");
        let expanded = false;
        more.addEventListener("click", (e) => {
          e.stopPropagation();
          expanded = !expanded;
          para.textContent = expanded ? full + " " : full.slice(0, maxLen).trimEnd() + "… ";
          more.textContent = expanded ? "Show less" : "Read more";
        });
        wrap.appendChild(more);
      }
    }

    if (elements.media !== false && p.imageUrl) {
      const img = el("img", { width: "100%", borderRadius: "8px", objectFit: "cover", maxHeight: "320px", display: "block" });
      img.src = p.imageUrl;
      img.referrerPolicy = "no-referrer";
      img.loading = "lazy";
      img.onerror = () => img.remove();
      wrap.appendChild(img);
    }

    const stats = el("div", { display: "flex", gap: "16px", fontSize: "13px", color: muted, marginTop: "2px" });
    if (elements.likes !== false && p.likeCount != null) stats.appendChild(el("span", {}, `👍 ${p.likeCount.toLocaleString()}`));
    if (elements.comments !== false && p.commentCount != null) stats.appendChild(el("span", {}, `💬 ${p.commentCount.toLocaleString()}`));
    if (elements.reposts !== false && p.repostCount != null) stats.appendChild(el("span", {}, `🔁 ${p.repostCount.toLocaleString()}`));
    if (stats.childElementCount > 0) wrap.appendChild(stats);

    return wrap;
  }

  function linkedinHeader(company: LinkedinCompanyMeta, lcfg: LinkedinConfig): HTMLElement {
    const header = lcfg.header ?? {};
    const style = lcfg.style ?? {};
    const dark = style.colorScheme === "dark";
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#1a1a1a");
    const accent = style.accentColor ?? "#0a66c2";
    const muted = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";

    const bar = el("div", {
      display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap",
      marginBottom: "16px", color: fg,
    });

    if (header.showLogo !== false) {
      if (company.logoUrl) {
        const img = el("img", { width: "44px", height: "44px", borderRadius: "8px", objectFit: "cover", flex: "0 0 auto" });
        img.src = company.logoUrl;
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { img.replaceWith(linkedinLogo(34)); };
        bar.appendChild(img);
      } else {
        bar.appendChild(linkedinLogo(34));
      }
    }

    const left = el("div", { display: "flex", flexDirection: "column", gap: "2px", minWidth: "0", flex: "1" });
    if (header.showName !== false) {
      left.appendChild(el("span", { fontSize: "15px", fontWeight: "700", lineHeight: "1.2", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, header.title || company.name));
    }
    const sub = el("div", { display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: muted });
    if (header.showTagline !== false && company.tagline) {
      sub.appendChild(el("span", { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, company.tagline));
    }
    if (header.showFollowers !== false && company.followerCount != null) {
      sub.appendChild(el("span", { flex: "0 0 auto" }, `${company.followerCount.toLocaleString()} followers`));
    }
    if (sub.childElementCount > 0) left.appendChild(sub);
    bar.appendChild(left);

    if (header.showFollowButton !== false) {
      const link = company.profileLink || company.profileUrl;
      if (link) {
        const a = el("a", {
          display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px",
          background: accent, color: "#fff", borderRadius: "999px", fontSize: "13px",
          fontWeight: "600", textDecoration: "none", marginLeft: "auto", flex: "0 0 auto",
        }, "+ Follow");
        a.href = link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        bar.appendChild(a);
      }
    }

    return bar;
  }

  function renderLinkedin(el2: HTMLElement, feed: Feed) {
    const lcfg: LinkedinConfig = feed.config?.linkedin ?? {};
    const company = feed.meta.company ?? null;
    const layout = lcfg.layout ?? {};
    const style = lcfg.style ?? {};
    const dark = style.colorScheme === "dark";

    if (!company) {
      el2.appendChild(el("div", { textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" }, "No LinkedIn profile connected yet."));
      return;
    }

    if (lcfg.header?.show !== false) {
      el2.appendChild(linkedinHeader(company, lcfg));
    }

    let posts = (feed.items as LinkedinPostItem[]).slice();
    const max = layout.maxPosts ?? 9;
    if (max > 0) posts = posts.slice(0, max);

    if (posts.length === 0) {
      el2.appendChild(el("div", { textAlign: "center", padding: "24px", color: dark ? "rgba(255,255,255,0.5)" : "#999", fontSize: "14px" }, "No posts to display."));
    } else {
      const gap = layout.gap ?? "16px";
      const type = layout.type ?? "grid";

      if (type === "carousel") {
        const track = el("div", {
          display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory",
          paddingBottom: "8px", scrollBehavior: "smooth",
        });
        for (const p of posts) {
          const card = linkedinPostCard(p, lcfg, company);
          card.style.cssText += css({ flex: "0 0 320px", maxWidth: "320px", scrollSnapAlign: "start" });
          track.appendChild(card);
        }
        el2.appendChild(track);
        if (layout.sliderSettings?.arrows !== false && posts.length > 1) {
          const nav = el("div", { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "10px" });
          const accent = style.accentColor ?? "#0a66c2";
          const mk = (label: string, dir: number) => {
            const b = el("button", {
              width: "34px", height: "34px", borderRadius: "50%", border: `1px solid ${accent}`,
              background: "transparent", color: accent, cursor: "pointer", fontSize: "16px", lineHeight: "1",
            }, label);
            b.addEventListener("click", () => track.scrollBy({ left: dir * 340, behavior: "smooth" }));
            return b;
          };
          nav.appendChild(mk("‹", -1));
          nav.appendChild(mk("›", 1));
          el2.appendChild(nav);
        }
      } else if (type === "list") {
        const list = el("div", { display: "flex", flexDirection: "column", gap, width: layout.width ?? "100%" });
        for (const p of posts) list.appendChild(linkedinPostCard(p, lcfg, company));
        el2.appendChild(list);
      } else if (type === "masonry") {
        const cols = Math.max(1, layout.columns ?? 3);
        const masonry = el("div", { columnCount: String(cols), columnGap: gap, width: layout.width ?? "100%" });
        for (const p of posts) {
          const card = linkedinPostCard(p, lcfg, company);
          card.style.cssText += css({ breakInside: "avoid", marginBottom: gap, width: "100%" });
          masonry.appendChild(card);
        }
        el2.appendChild(masonry);
      } else {
        const cols = Math.max(1, layout.columns ?? 3);
        const grid = el("div", {
          display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap, width: layout.width ?? "100%",
        });
        for (const p of posts) grid.appendChild(linkedinPostCard(p, lcfg, company));
        el2.appendChild(grid);
      }
    }

    if (lcfg.settings?.showBranding !== false) {
      const brandMuted = dark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)";
      el2.appendChild(el("div", { textAlign: "center", fontSize: "11px", color: brandMuted, marginTop: "12px" }, "Powered by widgetthingy"));
    }

    if (style.customCss) {
      const s = document.createElement("style");
      s.textContent = style.customCss;
      document.head.appendChild(s);
    }
  }

  // --------------------------------------------------- tiktok rendering -----
  function tiktokLogo(size: number): HTMLElement {
    const span = el("span", { display: "inline-flex", flex: "0 0 auto", lineHeight: "0" });
    span.innerHTML =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">` +
      `<path fill="#25F4EE" d="M16.5 2h-3v13.8a2.6 2.6 0 1 1-2.6-2.6c.24 0 .47.03.7.1V9.9a5.9 5.9 0 1 0 5.9 5.9V8.7a6.7 6.7 0 0 0 3.5 1V6.6a3.6 3.6 0 0 1-2.8-1.5A3.6 3.6 0 0 1 16.5 2z" transform="translate(-1 0)"/>` +
      `<path fill="#FE2C55" d="M17.5 2h-3v13.8a2.6 2.6 0 1 1-2.6-2.6c.24 0 .47.03.7.1V9.9a5.9 5.9 0 1 0 5.9 5.9V8.7a6.7 6.7 0 0 0 3.5 1V6.6a3.6 3.6 0 0 1-2.8-1.5A3.6 3.6 0 0 1 17.5 2z" transform="translate(1 1)"/>` +
      `<path fill="currentColor" d="M17 2h-3v13.8a2.6 2.6 0 1 1-2.6-2.6c.24 0 .47.03.7.1V9.9a5.9 5.9 0 1 0 5.9 5.9V8.7a6.7 6.7 0 0 0 3.5 1V6.6a3.6 3.6 0 0 1-2.8-1.5A3.6 3.6 0 0 1 17 2z"/>` +
      `</svg>`;
    return span;
  }

  function tiktokPlayIcon(size: number): HTMLElement {
    const span = el("span", { display: "inline-flex", lineHeight: "0" });
    span.innerHTML =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="#fff" aria-hidden="true">` +
      `<path d="M8 5v14l11-7z"/></svg>`;
    return span;
  }

  function compact(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
    return String(n);
  }

  function tiktokPostCard(p: TiktokPostItem, tcfg: TiktokConfig, account: TiktokAccountMeta | null): HTMLElement {
    const style = tcfg.style ?? {};
    const post = tcfg.post ?? {};
    const elements = post.elements ?? {};
    const dark = style.colorScheme === "dark";
    const bg = style.bgColor ?? (dark ? "#1f1f1f" : "#ffffff");
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#161823");
    const accent = style.accentColor ?? "#fe2c55";
    const borderColor = style.borderColor ?? (dark ? "rgba(255,255,255,0.12)" : "#e0e0e0");
    const muted = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";

    const clickable = post.clickAction !== "none" && !!p.postUrl;
    const wrap = el("div", {
      background: bg, color: fg, border: `1px solid ${borderColor}`,
      borderRadius: "12px", overflow: "hidden", boxSizing: "border-box",
      display: "flex", flexDirection: "column",
      cursor: clickable ? "pointer" : "default",
    });
    if (clickable) {
      wrap.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).closest("a,button")) return;
        window.open(p.postUrl!, "_blank", "noopener");
      });
    }

    if (elements.cover !== false) {
      const ratio = post.aspectRatio === "1:1" ? "1 / 1" : "9 / 16";
      const thumb = el("div", {
        position: "relative", width: "100%", aspectRatio: ratio,
        background: dark ? "#000" : "#f0f0f0", overflow: "hidden",
      });
      if (p.coverUrl) {
        const img = el("img", { width: "100%", height: "100%", objectFit: "cover", display: "block" });
        img.src = proxyMedia(p.coverUrl);
        img.referrerPolicy = "no-referrer";
        img.loading = "lazy";
        img.onerror = () => { img.style.display = "none"; };
        thumb.appendChild(img);
      }
      // Play affordance — thumbnails link out to TikTok (no inline player).
      const play = el("div", {
        position: "absolute", inset: "0", display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(0,0,0,0.12)", transition: "background 0.2s",
      });
      const disc = el("div", {
        width: "44px", height: "44px", borderRadius: "50%", background: "rgba(0,0,0,0.55)",
        display: "flex", alignItems: "center", justifyContent: "center", paddingLeft: "3px",
      });
      disc.appendChild(tiktokPlayIcon(22));
      play.appendChild(disc);
      thumb.appendChild(play);
      wrap.addEventListener("mouseenter", () => (play.style.background = "rgba(0,0,0,0.28)"));
      wrap.addEventListener("mouseleave", () => (play.style.background = "rgba(0,0,0,0.12)"));

      if (elements.views !== false && p.viewCount != null) {
        const views = el("div", {
          position: "absolute", left: "8px", bottom: "8px", display: "flex", alignItems: "center", gap: "4px",
          color: "#fff", fontSize: "12px", fontWeight: "600", textShadow: "0 1px 2px rgba(0,0,0,0.6)",
        });
        views.appendChild(tiktokPlayIcon(12));
        views.appendChild(el("span", {}, compact(p.viewCount)));
        thumb.appendChild(views);
      }
      if (elements.tiktokLogo !== false) {
        const logo = el("div", { position: "absolute", right: "8px", top: "8px", color: "#fff" });
        logo.appendChild(tiktokLogo(20));
        thumb.appendChild(logo);
      }
      wrap.appendChild(thumb);
    }

    const body = el("div", { padding: "12px", display: "flex", flexDirection: "column", gap: "8px" });

    const authorName = p.authorName ?? account?.displayName ?? account?.handle ?? "";
    const handle = p.authorHandle ?? account?.handle ?? null;
    if (elements.author !== false && (authorName || handle)) {
      const top = el("div", { display: "flex", alignItems: "center", gap: "8px", minWidth: "0" });
      const avatarUrl = p.authorAvatarUrl ?? account?.avatarUrl ?? null;
      if (avatarUrl) {
        const img = el("img", { width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover", flex: "0 0 auto" });
        img.src = proxyMedia(avatarUrl);
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { img.replaceWith(avatarInitial(authorName || handle || "?", 32, accent)); };
        top.appendChild(img);
      } else {
        top.appendChild(avatarInitial(authorName || handle || "?", 32, accent));
      }
      const nameWrap = el("div", { display: "flex", flexDirection: "column", minWidth: "0", flex: "1" });
      if (authorName) nameWrap.appendChild(el("span", { fontSize: "13px", fontWeight: "600", lineHeight: "1.2", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, authorName));
      if (handle) nameWrap.appendChild(el("span", { fontSize: "12px", color: muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, `@${handle}`));
      top.appendChild(nameWrap);
      body.appendChild(top);
    }

    if (elements.caption !== false && p.caption) {
      const maxLen = post.captionMaxLength ?? 120;
      const cap = p.caption.length > maxLen ? p.caption.slice(0, maxLen).trimEnd() + "…" : p.caption;
      body.appendChild(el("p", { margin: "0", fontSize: "13px", lineHeight: "1.5", color: fg, whiteSpace: "pre-wrap" }, cap));
    }

    const stats = el("div", { display: "flex", gap: "14px", alignItems: "center", fontSize: "12px", color: muted, flexWrap: "wrap" });
    if (elements.likes !== false && p.likeCount != null) stats.appendChild(el("span", {}, `♥ ${compact(p.likeCount)}`));
    if (elements.comments !== false && p.commentCount != null) stats.appendChild(el("span", {}, `💬 ${compact(p.commentCount)}`));
    if (elements.date !== false && p.publishedAt) stats.appendChild(el("span", {}, formatDate(p.publishedAt)));
    if (stats.childElementCount > 0) body.appendChild(stats);

    if (body.childElementCount > 0) wrap.appendChild(body);
    return wrap;
  }

  function tiktokHeader(account: TiktokAccountMeta, tcfg: TiktokConfig): HTMLElement {
    const header = tcfg.header ?? {};
    const style = tcfg.style ?? {};
    const dark = style.colorScheme === "dark";
    const fg = style.textColor ?? (dark ? "#f1f1f1" : "#161823");
    const accent = style.accentColor ?? "#fe2c55";
    const muted = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";
    const name = account.displayName ?? (account.handle ? `@${account.handle}` : "TikTok");

    const bar = el("div", {
      display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap",
      marginBottom: "16px", color: fg,
    });

    if (header.showAvatar !== false) {
      if (account.avatarUrl) {
        const img = el("img", { width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover", flex: "0 0 auto" });
        img.src = proxyMedia(account.avatarUrl);
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { img.replaceWith(avatarInitial(name, 44, accent)); };
        bar.appendChild(img);
      } else {
        bar.appendChild(avatarInitial(name, 44, accent));
      }
    }

    const left = el("div", { display: "flex", flexDirection: "column", gap: "2px", minWidth: "0", flex: "1" });
    if (header.showName !== false) {
      left.appendChild(el("span", { fontSize: "15px", fontWeight: "700", lineHeight: "1.2", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, header.title || name));
    }
    const sub = el("div", { display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: muted });
    if (header.showHandle !== false && account.handle) {
      sub.appendChild(el("span", { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, `@${account.handle}`));
    }
    if (header.showFollowers !== false && account.followerCount != null) {
      sub.appendChild(el("span", { flex: "0 0 auto" }, `${compact(account.followerCount)} followers`));
    }
    if (sub.childElementCount > 0) left.appendChild(sub);
    bar.appendChild(left);

    if (header.showFollowButton !== false) {
      const link = account.profileUrl || (account.handle ? `https://www.tiktok.com/@${account.handle}` : null);
      if (link) {
        const a = el("a", {
          display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 18px",
          background: accent, color: "#fff", borderRadius: "8px", fontSize: "13px",
          fontWeight: "600", textDecoration: "none", marginLeft: "auto", flex: "0 0 auto",
        }, "Follow");
        a.href = link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        bar.appendChild(a);
      }
    }

    return bar;
  }

  function renderTiktok(el2: HTMLElement, feed: Feed) {
    const tcfg: TiktokConfig = feed.config?.tiktok ?? {};
    const account = feed.meta.tiktok ?? null;
    const layout = tcfg.layout ?? {};
    const style = tcfg.style ?? {};
    const dark = style.colorScheme === "dark";

    if (tcfg.header?.show !== false && account) {
      el2.appendChild(tiktokHeader(account, tcfg));
    }

    let posts = (feed.items as TiktokPostItem[]).slice();
    const max = layout.maxPosts ?? 9;
    if (max > 0) posts = posts.slice(0, max);

    if (posts.length === 0) {
      el2.appendChild(el("div", { textAlign: "center", padding: "40px", color: dark ? "rgba(255,255,255,0.5)" : "#999", fontSize: "14px" }, "No TikTok posts to display yet."));
    } else {
      const gap = layout.gap ?? "12px";
      const type = layout.type ?? "grid";

      if (type === "carousel") {
        const track = el("div", {
          display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory",
          paddingBottom: "8px", scrollBehavior: "smooth",
        });
        for (const p of posts) {
          const card = tiktokPostCard(p, tcfg, account);
          card.style.cssText += css({ flex: "0 0 240px", maxWidth: "240px", scrollSnapAlign: "start" });
          track.appendChild(card);
        }
        el2.appendChild(track);
        if (layout.sliderSettings?.arrows !== false && posts.length > 1) {
          const nav = el("div", { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "10px" });
          const accent = style.accentColor ?? "#fe2c55";
          const mk = (label: string, dir: number) => {
            const b = el("button", {
              width: "34px", height: "34px", borderRadius: "50%", border: `1px solid ${accent}`,
              background: "transparent", color: accent, cursor: "pointer", fontSize: "16px", lineHeight: "1",
            }, label);
            b.addEventListener("click", () => track.scrollBy({ left: dir * 260, behavior: "smooth" }));
            return b;
          };
          nav.appendChild(mk("‹", -1));
          nav.appendChild(mk("›", 1));
          el2.appendChild(nav);
        }
      } else if (type === "list") {
        const list = el("div", { display: "flex", flexDirection: "column", gap, width: layout.width ?? "100%" });
        for (const p of posts) list.appendChild(tiktokPostCard(p, tcfg, account));
        el2.appendChild(list);
      } else if (type === "masonry") {
        const cols = Math.max(1, layout.columns ?? 3);
        const masonry = el("div", { columnCount: String(cols), columnGap: gap, width: layout.width ?? "100%" });
        for (const p of posts) {
          const card = tiktokPostCard(p, tcfg, account);
          card.style.cssText += css({ breakInside: "avoid", marginBottom: gap, width: "100%" });
          masonry.appendChild(card);
        }
        el2.appendChild(masonry);
      } else {
        const cols = Math.max(1, layout.columns ?? 3);
        const grid = el("div", {
          display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap, width: layout.width ?? "100%",
        });
        for (const p of posts) grid.appendChild(tiktokPostCard(p, tcfg, account));
        el2.appendChild(grid);
      }
    }

    if (tcfg.settings?.showBranding !== false) {
      const brandMuted = dark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)";
      el2.appendChild(el("div", { textAlign: "center", fontSize: "11px", color: brandMuted, marginTop: "12px" }, "Powered by widgetthingy"));
    }

    if (style.customCss) {
      const s = document.createElement("style");
      s.textContent = style.customCss;
      document.head.appendChild(s);
    }
  }

  // ------------------------------------------------------------- bootstrap --
  async function renderWidget(container: HTMLElement, widgetId: string) {
    container.innerHTML = "";
    container.style.fontFamily = "system-ui, -apple-system, sans-serif";

    const loader = el("div", { textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" }, "Loading…");
    container.appendChild(loader);

    try {
      const feed = await fetchFeed(widgetId, { offset: 0, limit: INITIAL_PAGE });
      container.innerHTML = "";
      if (feed.type === "google_reviews") {
        renderGoogleReviews(container, feed);
      } else if (feed.type === "linkedin") {
        renderLinkedin(container, feed);
      } else if (feed.type === "tiktok") {
        renderTiktok(container, feed);
      } else {
        // Isolate the Instagram widget in Shadow DOM: its inline styles and any
        // custom CSS stay inside the shadow tree, so the widget can't conflict
        // with — or be broken by — the host page's styles.
        const root = container.attachShadow({ mode: "open" });
        const mount = el("div", { fontFamily: "system-ui, -apple-system, sans-serif", display: "block" });
        mount.className = "instawidget";
        root.appendChild(mount);
        renderInstagram(mount, feed, widgetId);
      }
    } catch {
      container.innerHTML = "";
      container.appendChild(el("div", { textAlign: "center", padding: "20px", color: "#e00", fontSize: "13px" }, "Failed to load widget."));
    }
  }

  // Marker set on a script tag once its widget has been mounted, so re-running
  // discovery (via the MutationObserver below, or a second init() call) never
  // creates a second container or double-renders the same feed.
  const INITIALIZED_ATTR = "data-instawidget-initialized";

  function mountScript(script: HTMLScriptElement) {
    if (script.hasAttribute(INITIALIZED_ATTR)) return;
    const widgetId = script.getAttribute("data-widget-id");
    if (!widgetId) return;
    script.setAttribute(INITIALIZED_ATTR, "true");
    const container = document.createElement("div");
    container.id = `instawidget-${widgetId}`;
    container.className = "instawidget";
    script.parentNode?.insertBefore(container, script.nextSibling);
    renderWidget(container, widgetId);
  }

  function init() {
    const scripts = document.querySelectorAll<HTMLScriptElement>("script[data-widget-id]");
    scripts.forEach(mountScript);
  }

  // On single-page-app sites the embed <script data-widget-id> tag is often
  // added to the DOM after initial load, or a client-side route change removes
  // and re-adds it. Watch the document for newly inserted script tags and mount
  // them when they appear. The observer is set up once and coexists with the
  // DOMContentLoaded / immediate-run paths; idempotent mounting (via
  // INITIALIZED_ATTR) prevents duplicates when both fire for the same tag.
  function observeDynamicInsertions() {
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches?.("script[data-widget-id]")) {
            mountScript(node as HTMLScriptElement);
          }
          // A wrapper element may be inserted with the script tag nested inside.
          node
            .querySelectorAll?.<HTMLScriptElement>("script[data-widget-id]")
            .forEach(mountScript);
        });
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  observeDynamicInsertions();
})();

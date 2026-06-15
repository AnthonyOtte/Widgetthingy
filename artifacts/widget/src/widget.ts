// Embeddable widget bundle (IIFE) — renders either an Instagram feed or a
// Google Reviews block from a single unified /feed endpoint.
// Usage: <script src="/api/widget.js" data-widget-id="WIDGET_ID"></script>

(function () {
  const API_BASE =
    (document.currentScript as HTMLScriptElement | null)?.src.replace(
      /\/api\/widget\.js.*$/,
      ""
    ) ?? "";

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
    };
    post?: {
      aspectRatio?: "1:1" | "4:5";
      elements?: {
        user?: boolean;
        date?: boolean;
        instagramLink?: boolean;
        likesCount?: boolean;
        commentsCount?: boolean;
        text?: boolean;
      };
      clickAction?: "popup" | "instagram" | "none";
    };
    style?: {
      colorScheme?: string;
      postStyle?: { bgColor?: string; textColor?: string; linksColor?: string };
      loadMoreButton?: { bgColor?: string; textColor?: string };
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

  interface Feed {
    type: "instagram" | "google_reviews" | "linkedin";
    config: (InstagramConfig & { google?: GoogleConfig; linkedin?: LinkedinConfig }) | null;
    items: Post[] | Review[] | LinkedinPostItem[];
    meta: { account?: Account | null; place?: Place | null; company?: LinkedinCompanyMeta | null };
    total: number;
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
  function createPopup(post: Post, account: Account | undefined, config: InstagramConfig): HTMLElement {
    const overlay = el("div", {
      position: "fixed",
      inset: "0",
      background: "rgba(0,0,0,0.85)",
      zIndex: "999999",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px",
    });
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });

    const bg = config.style?.postStyle?.bgColor ?? "#fff";
    const fg = config.style?.postStyle?.textColor ?? "#000";
    const modal = el("div", {
      background: bg,
      color: fg,
      borderRadius: "12px",
      overflow: "hidden",
      maxWidth: "860px",
      width: "100%",
      display: "flex",
      maxHeight: "90vh",
      boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
    });

    const mediaEl = document.createElement(post.mediaType === "VIDEO" ? "video" : "img") as HTMLImageElement | HTMLVideoElement;
    mediaEl.src = post.thumbnailUrl ?? post.mediaUrl;
    (mediaEl as HTMLVideoElement).controls = post.mediaType === "VIDEO";
    mediaEl.style.cssText = css({ width: "50%", minWidth: "50%", objectFit: "cover", maxHeight: "80vh" });

    const info = el("div", { flex: "1", padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" });

    if (account) {
      const user = el("div", { display: "flex", alignItems: "center", gap: "10px", borderBottom: `1px solid ${fg}22`, paddingBottom: "12px" });
      if (account.profilePicUrl) {
        const pic = el("img", { width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover" });
        pic.src = account.profilePicUrl;
        user.appendChild(pic);
      }
      user.appendChild(el("span", { fontWeight: "600", fontSize: "14px" }, `@${account.username}`));
      info.appendChild(user);
    }

    if (post.caption) {
      info.appendChild(el("p", { fontSize: "14px", lineHeight: "1.5", margin: "0", whiteSpace: "pre-wrap" }, post.caption));
    }

    const meta = el("div", { fontSize: "12px", opacity: "0.6", display: "flex", gap: "12px", marginTop: "auto", paddingTop: "12px" });
    let metaText = "";
    if (post.likeCount != null) metaText += `${post.likeCount} likes  `;
    metaText += formatDate(post.timestamp);
    meta.textContent = metaText;
    info.appendChild(meta);

    const igLink = el("a", {
      display: "inline-block", padding: "8px 16px", background: "#e1306c", color: "#fff",
      borderRadius: "6px", fontSize: "13px", fontWeight: "600", textDecoration: "none", textAlign: "center",
    }, "View on Instagram");
    igLink.href = post.permalink;
    igLink.target = "_blank";
    igLink.rel = "noopener noreferrer";
    info.appendChild(igLink);

    const close = el("button", {
      position: "absolute", top: "16px", right: "20px", background: "transparent",
      border: "none", color: "#fff", fontSize: "20px", cursor: "pointer", zIndex: "1",
    }, "✕");
    close.addEventListener("click", () => overlay.remove());
    overlay.appendChild(close);

    modal.appendChild(mediaEl);
    modal.appendChild(info);
    overlay.appendChild(modal);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") overlay.remove(); }, { once: true });
    return overlay;
  }

  function renderInstagram(el2: HTMLElement, feed: Feed) {
    const posts = feed.items as Post[];
    const account = feed.meta.account ?? undefined;
    const config: InstagramConfig = feed.config ?? {};
    const layout = config.layout ?? {};
    const postCfg = config.post ?? {};
    const styleCfg = config.style ?? {};
    const filters = config.filters ?? {};

    let displayPosts = posts;
    if (filters.maxPosts && filters.maxPosts > 0) displayPosts = displayPosts.slice(0, filters.maxPosts);

    if (displayPosts.length === 0) {
      el2.appendChild(el("div", { textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" }, "No posts to display."));
      return;
    }

    const cols = layout.columnsMode === "manual" ? (layout.columns ?? 3) : 3;
    const rows = layout.rows ?? 2;
    const gap = layout.gap ?? "4px";
    const maxVisible = cols * rows;

    if (layout.feedTitle) {
      el2.appendChild(el("h2", { margin: "0 0 12px 0", fontSize: "18px", fontWeight: "600", color: styleCfg.postStyle?.textColor ?? "#000" }, layout.feedTitle));
    }

    const grid = el("div", { display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap, width: layout.width ?? "100%" });

    const buildCell = (post: Post) => {
      const ar = postCfg.aspectRatio === "4:5" ? "4/5" : "1/1";
      const cell = el("div", {
        position: "relative", overflow: "hidden", aspectRatio: ar,
        background: styleCfg.postStyle?.bgColor ?? "#f0f0f0",
        cursor: postCfg.clickAction !== "none" ? "pointer" : "default",
      });
      const media = document.createElement(post.mediaType === "VIDEO" ? "video" : "img") as HTMLImageElement | HTMLVideoElement;
      media.src = post.thumbnailUrl ?? post.mediaUrl;
      media.style.cssText = css({ width: "100%", height: "100%", objectFit: "cover", display: "block" });
      (media as HTMLImageElement).loading = "lazy";
      cell.appendChild(media);

      const overlay = el("div", {
        position: "absolute", inset: "0", background: "rgba(0,0,0,0.4)", opacity: "0",
        transition: "opacity 0.2s", display: "flex", alignItems: "center", justifyContent: "center",
        flexDirection: "column", gap: "4px", color: "#fff", fontSize: "13px", fontWeight: "600",
      });
      const stats: string[] = [];
      if (postCfg.elements?.likesCount !== false && post.likeCount != null) stats.push(`${post.likeCount} likes`);
      if (postCfg.elements?.commentsCount !== false && post.commentsCount != null) stats.push(`${post.commentsCount} comments`);
      overlay.textContent = stats.join("  ");
      cell.appendChild(overlay);
      cell.addEventListener("mouseenter", () => (overlay.style.opacity = "1"));
      cell.addEventListener("mouseleave", () => (overlay.style.opacity = "0"));

      if (postCfg.clickAction === "popup") {
        cell.addEventListener("click", () => document.body.appendChild(createPopup(post, account, config)));
      } else if (postCfg.clickAction === "instagram") {
        cell.addEventListener("click", () => window.open(post.permalink, "_blank", "noopener"));
      }
      return cell;
    };

    let shown = 0;
    for (const post of displayPosts) {
      if (shown >= maxVisible) break;
      shown++;
      grid.appendChild(buildCell(post));
    }
    el2.appendChild(grid);

    if (posts.length > maxVisible) {
      const btnBg = styleCfg.loadMoreButton?.bgColor ?? "#000";
      const btnFg = styleCfg.loadMoreButton?.textColor ?? "#fff";
      const btn = el("button", {
        display: "block", margin: "16px auto 0", padding: "10px 28px", background: btnBg, color: btnFg,
        border: "none", borderRadius: "6px", fontSize: "14px", fontWeight: "600", cursor: "pointer",
      }, "Load more");
      let visibleCount = maxVisible;
      btn.addEventListener("click", () => {
        const next = displayPosts.slice(visibleCount, visibleCount + maxVisible);
        visibleCount += next.length;
        for (const post of next) grid.appendChild(buildCell(post));
        if (visibleCount >= displayPosts.length) btn.remove();
      });
      el2.appendChild(btn);
    }

    if (styleCfg.customCss) {
      const style = document.createElement("style");
      style.textContent = styleCfg.customCss;
      document.head.appendChild(style);
    }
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

  // ------------------------------------------------------------- bootstrap --
  async function renderWidget(container: HTMLElement, widgetId: string) {
    container.innerHTML = "";
    container.style.fontFamily = "system-ui, -apple-system, sans-serif";

    const loader = el("div", { textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" }, "Loading…");
    container.appendChild(loader);

    try {
      const res = await fetch(`${API_BASE}/api/widgets/${widgetId}/feed`);
      if (!res.ok) throw new Error("Failed to load feed");
      const feed: Feed = await res.json();
      container.innerHTML = "";
      if (feed.type === "google_reviews") {
        renderGoogleReviews(container, feed);
      } else if (feed.type === "linkedin") {
        renderLinkedin(container, feed);
      } else {
        renderInstagram(container, feed);
      }
    } catch (err) {
      container.innerHTML = "";
      container.appendChild(el("div", { textAlign: "center", padding: "20px", color: "#e00", fontSize: "13px" }, "Failed to load widget."));
    }
  }

  function init() {
    const scripts = document.querySelectorAll<HTMLScriptElement>("script[data-widget-id]");
    scripts.forEach((script) => {
      const widgetId = script.getAttribute("data-widget-id");
      if (!widgetId) return;
      const container = document.createElement("div");
      container.id = `instawidget-${widgetId}`;
      container.className = "instawidget";
      script.parentNode?.insertBefore(container, script.nextSibling);
      renderWidget(container, widgetId);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

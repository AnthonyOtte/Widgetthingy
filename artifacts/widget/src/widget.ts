// Instagram Feed Widget — embeddable IIFE bundle
// Usage: <script src="/api/widget.js" data-widget-id="WIDGET_ID"></script>

(function () {
  const API_BASE =
    (document.currentScript as HTMLScriptElement | null)?.src.replace(/\/api\/widget\.js.*$/, "") ?? "";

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

  interface Config {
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

  interface WidgetData {
    posts: Post[];
    total: number;
    account?: Account;
  }

  function css(styles: Record<string, string>): string {
    return Object.entries(styles)
      .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`)
      .join(";");
  }

  function formatDate(ts: string): string {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function createPopup(post: Post, account: Account | undefined, config: Config): HTMLElement {
    const overlay = document.createElement("div");
    overlay.style.cssText = css({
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

    const modal = document.createElement("div");
    const bg = config.style?.postStyle?.bgColor ?? "#fff";
    const fg = config.style?.postStyle?.textColor ?? "#000";
    modal.style.cssText = css({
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

    // Media
    const mediaEl = document.createElement(post.mediaType === "VIDEO" ? "video" : "img") as HTMLImageElement | HTMLVideoElement;
    mediaEl.src = post.thumbnailUrl ?? post.mediaUrl;
    (mediaEl as HTMLVideoElement).controls = post.mediaType === "VIDEO";
    mediaEl.style.cssText = css({
      width: "50%",
      minWidth: "50%",
      objectFit: "cover",
      maxHeight: "80vh",
    });

    // Info pane
    const info = document.createElement("div");
    info.style.cssText = css({
      flex: "1",
      padding: "20px",
      overflowY: "auto",
      display: "flex",
      flexDirection: "column",
      gap: "12px",
    });

    if (account) {
      const user = document.createElement("div");
      user.style.cssText = css({ display: "flex", alignItems: "center", gap: "10px", borderBottom: `1px solid ${fg}22`, paddingBottom: "12px" });
      if (account.profilePicUrl) {
        const pic = document.createElement("img");
        pic.src = account.profilePicUrl;
        pic.style.cssText = css({ width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover" });
        user.appendChild(pic);
      }
      const uname = document.createElement("span");
      uname.style.cssText = css({ fontWeight: "600", fontSize: "14px" });
      uname.textContent = `@${account.username}`;
      user.appendChild(uname);
      info.appendChild(user);
    }

    if (post.caption) {
      const cap = document.createElement("p");
      cap.style.cssText = css({ fontSize: "14px", lineHeight: "1.5", margin: "0", whiteSpace: "pre-wrap" });
      cap.textContent = post.caption;
      info.appendChild(cap);
    }

    const meta = document.createElement("div");
    meta.style.cssText = css({ fontSize: "12px", opacity: "0.6", display: "flex", gap: "12px", marginTop: "auto", paddingTop: "12px" });
    if (post.likeCount != null) {
      meta.textContent += `${post.likeCount} likes  `;
    }
    meta.textContent += formatDate(post.timestamp);
    info.appendChild(meta);

    const igLink = document.createElement("a");
    igLink.href = post.permalink;
    igLink.target = "_blank";
    igLink.rel = "noopener noreferrer";
    igLink.style.cssText = css({
      display: "inline-block",
      padding: "8px 16px",
      background: "#e1306c",
      color: "#fff",
      borderRadius: "6px",
      fontSize: "13px",
      fontWeight: "600",
      textDecoration: "none",
      textAlign: "center",
    });
    igLink.textContent = "View on Instagram";
    info.appendChild(igLink);

    // Close button
    const close = document.createElement("button");
    close.textContent = "✕";
    close.style.cssText = css({
      position: "absolute",
      top: "16px",
      right: "20px",
      background: "transparent",
      border: "none",
      color: "#fff",
      fontSize: "20px",
      cursor: "pointer",
      zIndex: "1",
    });
    close.addEventListener("click", () => overlay.remove());
    overlay.appendChild(close);

    modal.appendChild(mediaEl);
    modal.appendChild(info);
    overlay.appendChild(modal);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") overlay.remove();
    }, { once: true });

    return overlay;
  }

  async function renderWidget(el: HTMLElement, widgetId: string) {
    el.innerHTML = "";
    el.style.fontFamily = "system-ui, -apple-system, sans-serif";

    // Loading state
    const loader = document.createElement("div");
    loader.style.cssText = css({ textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" });
    loader.textContent = "Loading Instagram feed...";
    el.appendChild(loader);

    try {
      const [postsRes, configRes] = await Promise.all([
        fetch(`${API_BASE}/api/widgets/${widgetId}/posts`),
        fetch(`${API_BASE}/api/widgets/${widgetId}/config`),
      ]);

      if (!postsRes.ok) throw new Error("Failed to load posts");

      const widgetData: WidgetData = await postsRes.json();
      const config: Config = configRes.ok ? await configRes.json() : {};

      el.innerHTML = "";

      const { posts, account } = widgetData;
      const layout = config.layout ?? {};
      const postCfg = config.post ?? {};
      const styleCfg = config.style ?? {};
      const filters = config.filters ?? {};

      // Apply filters
      let displayPosts = posts;
      if (filters.maxPosts && filters.maxPosts > 0) {
        displayPosts = displayPosts.slice(0, filters.maxPosts);
      }

      if (displayPosts.length === 0) {
        const empty = document.createElement("div");
        empty.style.cssText = css({ textAlign: "center", padding: "40px", color: "#999", fontSize: "14px" });
        empty.textContent = "No posts to display.";
        el.appendChild(empty);
        return;
      }

      const cols = layout.columnsMode === "manual" ? (layout.columns ?? 3) : 3;
      const rows = layout.rows ?? 2;
      const gap = layout.gap ?? "4px";
      const maxVisible = cols * rows;

      // Feed title
      if (layout.feedTitle) {
        const title = document.createElement("h2");
        title.textContent = layout.feedTitle;
        title.style.cssText = css({
          margin: "0 0 12px 0",
          fontSize: "18px",
          fontWeight: "600",
          color: styleCfg.postStyle?.textColor ?? "#000",
        });
        el.appendChild(title);
      }

      const grid = document.createElement("div");
      grid.style.cssText = css({
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap,
        width: layout.width ?? "100%",
      });

      let shown = 0;
      for (const post of displayPosts) {
        if (shown >= maxVisible) break;
        shown++;

        const cell = document.createElement("div");
        const ar = postCfg.aspectRatio === "4:5" ? "4/5" : "1/1";
        cell.style.cssText = css({
          position: "relative",
          overflow: "hidden",
          aspectRatio: ar,
          background: styleCfg.postStyle?.bgColor ?? "#f0f0f0",
          cursor: postCfg.clickAction !== "none" ? "pointer" : "default",
        });

        const media = document.createElement(post.mediaType === "VIDEO" ? "video" : "img") as HTMLImageElement | HTMLVideoElement;
        media.src = post.thumbnailUrl ?? post.mediaUrl;
        media.style.cssText = css({ width: "100%", height: "100%", objectFit: "cover", display: "block" });
        (media as HTMLImageElement).loading = "lazy";
        cell.appendChild(media);

        // Hover overlay
        const overlay = document.createElement("div");
        overlay.style.cssText = css({
          position: "absolute",
          inset: "0",
          background: "rgba(0,0,0,0.4)",
          opacity: "0",
          transition: "opacity 0.2s",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: "4px",
          color: "#fff",
          fontSize: "13px",
          fontWeight: "600",
        });
        const stats: string[] = [];
        if (postCfg.elements?.likesCount !== false && post.likeCount != null) stats.push(`${post.likeCount} likes`);
        if (postCfg.elements?.commentsCount !== false && post.commentsCount != null) stats.push(`${post.commentsCount} comments`);
        overlay.textContent = stats.join("  ");
        cell.appendChild(overlay);

        cell.addEventListener("mouseenter", () => (overlay.style.opacity = "1"));
        cell.addEventListener("mouseleave", () => (overlay.style.opacity = "0"));

        // Click action
        if (postCfg.clickAction === "popup") {
          cell.addEventListener("click", () => {
            document.body.appendChild(createPopup(post, account, config));
          });
        } else if (postCfg.clickAction === "instagram") {
          cell.addEventListener("click", () => window.open(post.permalink, "_blank", "noopener"));
        }

        grid.appendChild(cell);
      }

      el.appendChild(grid);

      // Load more button if there are more posts
      if (posts.length > maxVisible) {
        const btn = document.createElement("button");
        btn.textContent = "Load more";
        const btnBg = styleCfg.loadMoreButton?.bgColor ?? "#000";
        const btnFg = styleCfg.loadMoreButton?.textColor ?? "#fff";
        btn.style.cssText = css({
          display: "block",
          margin: "16px auto 0",
          padding: "10px 28px",
          background: btnBg,
          color: btnFg,
          border: "none",
          borderRadius: "6px",
          fontSize: "14px",
          fontWeight: "600",
          cursor: "pointer",
        });
        let visibleCount = maxVisible;
        btn.addEventListener("click", () => {
          const next = displayPosts.slice(visibleCount, visibleCount + maxVisible);
          visibleCount += next.length;
          for (const post of next) {
            const cell = document.createElement("div");
            const ar = postCfg.aspectRatio === "4:5" ? "4/5" : "1/1";
            cell.style.cssText = css({
              position: "relative",
              overflow: "hidden",
              aspectRatio: ar,
              background: styleCfg.postStyle?.bgColor ?? "#f0f0f0",
              cursor: postCfg.clickAction !== "none" ? "pointer" : "default",
            });
            const img = document.createElement("img") as HTMLImageElement;
            img.src = post.thumbnailUrl ?? post.mediaUrl;
            img.style.cssText = css({ width: "100%", height: "100%", objectFit: "cover", display: "block" });
            img.loading = "lazy";
            cell.appendChild(img);
            if (postCfg.clickAction === "popup") {
              cell.addEventListener("click", () => document.body.appendChild(createPopup(post, account, config)));
            } else if (postCfg.clickAction === "instagram") {
              cell.addEventListener("click", () => window.open(post.permalink, "_blank", "noopener"));
            }
            grid.appendChild(cell);
          }
          if (visibleCount >= displayPosts.length) btn.remove();
        });
        el.appendChild(btn);
      }

      // Custom CSS
      if (styleCfg.customCss) {
        const style = document.createElement("style");
        style.textContent = styleCfg.customCss;
        document.head.appendChild(style);
      }
    } catch (err) {
      el.innerHTML = "";
      const errEl = document.createElement("div");
      errEl.style.cssText = css({ textAlign: "center", padding: "20px", color: "#e00", fontSize: "13px" });
      errEl.textContent = "Failed to load Instagram widget.";
      el.appendChild(errEl);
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

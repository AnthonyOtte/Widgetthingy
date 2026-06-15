import { useFetchWidgetLinkedinPosts, getFetchWidgetLinkedinPostsQueryKey, type LinkedinPost, type LinkedinCompany } from "@workspace/api-client-react";
import { Loader2, Linkedin as LinkedinIcon, ThumbsUp, MessageSquare, Repeat2, Users } from "lucide-react";

function LinkedinLogo({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="4" fill="#0a66c2" />
      <path
        fill="#fff"
        d="M7.2 9.6H4.8V19h2.4V9.6zM6 8.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zM19.2 19h-2.4v-4.6c0-1.1-.4-1.8-1.4-1.8-.8 0-1.2.5-1.4 1-.1.2-.1.5-.1.7V19H11.5s.03-7.6 0-9.4h2.4v1.3c.3-.5.9-1.2 2.2-1.2 1.6 0 2.9 1 2.9 3.3V19z"
      />
    </svg>
  );
}

function PostCard({ post, linkedin, colors }: { post: LinkedinPost; linkedin: any; colors: any }) {
  const el = linkedin.post?.elements ?? {};
  const maxLen = linkedin.post?.textMaxLength ?? 280;
  const text = post.text ?? "";
  const truncated = text.length > maxLen ? text.slice(0, maxLen).trimEnd() + "…" : text;

  return (
    <div
      style={{
        background: colors.bg,
        color: colors.text,
        border: `1px solid ${colors.borderColor}`,
        borderRadius: 12,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {el.authorAvatar !== false &&
          (post.authorAvatarUrl ? (
            <img src={post.authorAvatarUrl} alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: colors.accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 14 }}>
              {(post.authorName ?? "?").charAt(0).toUpperCase()}
            </div>
          ))}
        <div style={{ flex: 1, minWidth: 0 }}>
          {el.authorName !== false && <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{post.authorName}</div>}
          {el.date !== false && post.relativeTime && <div style={{ fontSize: 11, opacity: 0.6 }}>{post.relativeTime}</div>}
        </div>
        {el.linkedinLogo !== false && <LinkedinLogo size={18} />}
      </div>

      {el.text !== false && truncated && <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.9, whiteSpace: "pre-wrap" }}>{truncated}</div>}

      {el.media !== false && post.imageUrl && (
        <img src={post.imageUrl} alt="" style={{ width: "100%", borderRadius: 8, objectFit: "cover", maxHeight: 220 }} />
      )}

      {(el.likes !== false || el.comments !== false || el.reposts !== false) && (
        <div style={{ display: "flex", gap: 14, fontSize: 12, opacity: 0.7, marginTop: 2 }}>
          {el.likes !== false && post.likeCount != null && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><ThumbsUp size={13} /> {post.likeCount.toLocaleString()}</span>
          )}
          {el.comments !== false && post.commentCount != null && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><MessageSquare size={13} /> {post.commentCount.toLocaleString()}</span>
          )}
          {el.reposts !== false && post.repostCount != null && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Repeat2 size={13} /> {post.repostCount.toLocaleString()}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function LinkedinPreview({ widgetId, linkedin }: { widgetId: string; linkedin: any }) {
  const { data, isLoading } = useFetchWidgetLinkedinPosts(widgetId, { query: { enabled: !!widgetId, retry: false, queryKey: getFetchWidgetLinkedinPostsQueryKey(widgetId) } });

  const company: LinkedinCompany | null | undefined = data?.company;
  const scheme = linkedin.style?.colorScheme ?? "light";
  const isDark = scheme === "dark";
  const colors = {
    bg: linkedin.style?.bgColor ?? (isDark ? "#1f2937" : "#ffffff"),
    text: linkedin.style?.textColor ?? (isDark ? "#f3f4f6" : "#1a1a1a"),
    accent: linkedin.style?.accentColor ?? "#0a66c2",
    borderColor: linkedin.style?.borderColor ?? (isDark ? "rgba(255,255,255,0.12)" : "#e0e0e0"),
  };

  const containerStyle: React.CSSProperties = {
    background: colors.bg,
    color: colors.text,
    borderRadius: 16,
    padding: 16,
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
  };

  if (isLoading) {
    return (
      <div style={containerStyle} className="shadow-md border border-border">
        <div className="flex items-center justify-center gap-2 py-10 text-sm" style={{ opacity: 0.6 }}>
          <Loader2 className="h-4 w-4 animate-spin" /> Loading posts…
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="bg-card rounded-2xl shadow-md border border-border p-8 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
          <LinkedinIcon className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">No profile connected</p>
        <p className="text-xs text-muted-foreground mt-1">Connect a LinkedIn profile in the Source tab to preview posts.</p>
      </div>
    );
  }

  const header = linkedin.header ?? {};
  const layout = linkedin.layout ?? {};
  const type = layout.type ?? "grid";
  const maxPosts = layout.maxPosts ?? 9;
  const posts = (data?.posts ?? []).slice(0, maxPosts);
  const title = header.title || company.name;

  const headerBlock = header.show !== false && (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
      {header.showLogo !== false &&
        (company.logoUrl ? (
          <img src={company.logoUrl} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} />
        ) : (
          <LinkedinLogo size={32} />
        ))}
      <div style={{ flex: 1, minWidth: 0 }}>
        {header.showName !== false && (
          <div style={{ fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, opacity: 0.7 }}>
          {header.showTagline !== false && company.tagline && (
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{company.tagline}</span>
          )}
          {header.showFollowers !== false && company.followerCount != null && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
              <Users size={12} /> {company.followerCount.toLocaleString()}
            </span>
          )}
        </div>
      </div>
      {header.showFollowButton !== false && (
        <a
          href={company.profileLink || company.profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 12, fontWeight: 600, color: "#fff", background: colors.accent, padding: "6px 14px", borderRadius: 999, textDecoration: "none", flexShrink: 0 }}
        >
          + Follow
        </a>
      )}
    </div>
  );

  let body: React.ReactNode;
  if (posts.length === 0) {
    body = <div style={{ fontSize: 13, opacity: 0.6, padding: "20px 0", textAlign: "center" }}>No posts to display yet.</div>;
  } else if (type === "grid" || type === "masonry") {
    const cols = layout.columns ?? 3;
    body = (
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(cols, 2)}, minmax(0, 1fr))`, gap: layout.gap ?? "12px" }}>
        {posts.map((p) => <PostCard key={p.id} post={p} linkedin={linkedin} colors={colors} />)}
      </div>
    );
  } else if (type === "carousel") {
    body = (
      <div style={{ display: "flex", gap: layout.gap ?? "12px", overflowX: "auto", paddingBottom: 6 }}>
        {posts.map((p) => (
          <div key={p.id} style={{ flex: "0 0 80%" }}>
            <PostCard post={p} linkedin={linkedin} colors={colors} />
          </div>
        ))}
      </div>
    );
  } else {
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: layout.gap ?? "12px" }}>
        {posts.map((p) => <PostCard key={p.id} post={p} linkedin={linkedin} colors={colors} />)}
      </div>
    );
  }

  return (
    <div style={containerStyle} className="shadow-md border border-border">
      {headerBlock}
      {body}
    </div>
  );
}

import { useFetchWidgetReviews, getFetchWidgetReviewsQueryKey, type GoogleReview, type GooglePlace } from "@workspace/api-client-react";
import { Loader2, MapPin } from "lucide-react";

function GoogleG({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z" />
      <path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z" />
      <path fill="#FBBC05" d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34A21.99 21.99 0 0 0 2 24c0 3.55.85 6.91 2.34 9.88l7.35-5.7z" />
      <path fill="#EA4335" d="M24 9.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 2.97 29.93 1 24 1 15.4 1 7.96 5.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z" />
    </svg>
  );
}

function Stars({ rating, size = 15, color }: { rating: number; size?: number; color: string }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span style={{ position: "relative", display: "inline-block", fontSize: size, lineHeight: 1, whiteSpace: "nowrap", fontFamily: "Arial, sans-serif" }}>
      <span style={{ color: "rgba(0,0,0,0.15)", letterSpacing: 1 }}>★★★★★</span>
      <span style={{ color, letterSpacing: 1, position: "absolute", top: 0, left: 0, overflow: "hidden", width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}

function sortReviews(reviews: GoogleReview[], sorting: string) {
  const arr = [...reviews];
  switch (sorting) {
    case "newest":
      return arr.sort((a, b) => new Date(b.publishTime ?? 0).getTime() - new Date(a.publishTime ?? 0).getTime());
    case "highest":
      return arr.sort((a, b) => b.rating - a.rating);
    case "lowest":
      return arr.sort((a, b) => a.rating - b.rating);
    default:
      return arr;
  }
}

function ReviewCard({ review, google, colors }: { review: GoogleReview; google: any; colors: any }) {
  const el = google.card?.elements ?? {};
  const maxLen = google.card?.textMaxLength ?? 240;
  const border = google.card?.border !== false;
  const text = review.text ?? "";
  const truncated = text.length > maxLen ? text.slice(0, maxLen).trimEnd() + "…" : text;

  return (
    <div
      style={{
        background: colors.bg,
        color: colors.text,
        border: border ? `1px solid ${colors.borderColor}` : "none",
        borderRadius: 12,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        boxShadow: border ? "none" : "0 1px 3px rgba(0,0,0,0.08)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {el.authorPhoto !== false &&
          (review.authorPhotoUrl ? (
            <img src={review.authorPhotoUrl} alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: colors.accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 14 }}>
              {(review.authorName ?? "?").charAt(0).toUpperCase()}
            </div>
          ))}
        <div style={{ flex: 1, minWidth: 0 }}>
          {el.authorName !== false && <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{review.authorName}</div>}
          {el.date !== false && review.relativeTime && <div style={{ fontSize: 11, opacity: 0.6 }}>{review.relativeTime}</div>}
        </div>
        {el.googleLogo !== false && <GoogleG size={18} />}
      </div>
      {el.stars !== false && <Stars rating={review.rating} color={colors.star} />}
      {el.reviewText !== false && truncated && <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.9 }}>{truncated}</div>}
    </div>
  );
}

export function GoogleReviewsPreview({ widgetId, google }: { widgetId: string; google: any }) {
  const { data, isLoading } = useFetchWidgetReviews(widgetId, { query: { enabled: !!widgetId, retry: false, queryKey: getFetchWidgetReviewsQueryKey(widgetId) } });

  const place: GooglePlace | null | undefined = data?.place;
  const scheme = google.style?.colorScheme ?? "light";
  const isDark = scheme === "dark";
  const colors = {
    bg: google.style?.bgColor ?? (isDark ? "#1f2937" : "#ffffff"),
    text: google.style?.textColor ?? (isDark ? "#f3f4f6" : "#1f2937"),
    accent: google.style?.accentColor ?? "#4285f4",
    star: google.style?.starColor ?? "#fbbc04",
    borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
  };

  const containerStyle: React.CSSProperties = {
    background: colors.bg,
    color: colors.text,
    borderRadius: 16,
    padding: 16,
    fontFamily: "Roboto, Arial, sans-serif",
  };

  if (isLoading) {
    return (
      <div style={containerStyle} className="shadow-md border border-border">
        <div className="flex items-center justify-center gap-2 py-10 text-sm" style={{ opacity: 0.6 }}>
          <Loader2 className="h-4 w-4 animate-spin" /> Loading reviews…
        </div>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="bg-card rounded-2xl shadow-md border border-border p-8 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
          <MapPin className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">No place connected</p>
        <p className="text-xs text-muted-foreground mt-1">Connect a Google business in the Source tab to preview reviews.</p>
      </div>
    );
  }

  const header = google.header ?? {};
  const layout = google.layout ?? {};
  const type = layout.type ?? "grid";
  const minRating = google.filters?.minRating ?? 0;
  const maxReviews = layout.maxReviews ?? 6;

  let reviews = (data?.reviews ?? []).filter((r) => r.rating >= minRating);
  reviews = sortReviews(reviews, google.sorting ?? "relevant");
  if (type !== "badge") reviews = reviews.slice(0, maxReviews);

  const title = header.title || place.name;

  const headerBlock = header.show !== false && (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: type === "badge" ? 0 : 16, flexWrap: "wrap" }}>
      <GoogleG size={28} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
          {header.showOverallRating !== false && place.rating != null && <strong>{place.rating.toFixed(1)}</strong>}
          {header.showOverallRating !== false && place.rating != null && <Stars rating={place.rating} color={colors.star} />}
          {header.showReviewCount !== false && place.userRatingsTotal != null && (
            <span style={{ opacity: 0.6 }}>({place.userRatingsTotal.toLocaleString()})</span>
          )}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {header.showWriteReview !== false && (
          <a href={place.writeReviewUri} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, fontWeight: 600, color: "#fff", background: colors.accent, padding: "6px 12px", borderRadius: 999, textDecoration: "none" }}>
            Write a review
          </a>
        )}
        {header.showViewOnGoogle !== false && place.googleMapsUri && (
          <a href={place.googleMapsUri} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, fontWeight: 600, color: colors.accent, border: `1px solid ${colors.accent}`, padding: "6px 12px", borderRadius: 999, textDecoration: "none" }}>
            View on Google
          </a>
        )}
      </div>
    </div>
  );

  let body: React.ReactNode = null;
  if (type === "badge") {
    body = null;
  } else if (reviews.length === 0) {
    body = <div style={{ fontSize: 13, opacity: 0.6, padding: "20px 0", textAlign: "center" }}>No reviews match the current filters.</div>;
  } else if (type === "grid") {
    const cols = layout.columns ?? 3;
    body = (
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(cols, 2)}, minmax(0, 1fr))`, gap: layout.gap ?? "12px" }}>
        {reviews.map((r) => <ReviewCard key={r.id} review={r} google={google} colors={colors} />)}
      </div>
    );
  } else if (type === "carousel") {
    body = (
      <div style={{ display: "flex", gap: layout.gap ?? "12px", overflowX: "auto", paddingBottom: 6 }}>
        {reviews.map((r) => (
          <div key={r.id} style={{ flex: "0 0 80%" }}>
            <ReviewCard review={r} google={google} colors={colors} />
          </div>
        ))}
      </div>
    );
  } else {
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: layout.gap ?? "12px" }}>
        {reviews.map((r) => <ReviewCard key={r.id} review={r} google={google} colors={colors} />)}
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

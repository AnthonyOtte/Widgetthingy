// Google Places API client helpers.
// Docs: https://developers.google.com/maps/documentation/places/web-service
//
// We use the official API only (no scraping): Text Search to resolve a business
// to a place id, and Place Details to read the overall rating, total review
// count, and up to 5 reviews that Google returns.
//
// NOTE: this project's API key has the *legacy* Places API enabled, not the
// "Places API (New)" surface (places.googleapis.com), which returns
// API_KEY_SERVICE_BLOCKED. We therefore call the legacy maps.googleapis.com
// endpoints. The exported shape is API-version agnostic so callers don't care.

const API_KEY = process.env.GOOGLE_PLACES_API_KEY ?? "";

const TEXT_SEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json";
const DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json";

export function isPlacesConfigured(): boolean {
  return API_KEY.length > 0;
}

// Place ids are URL-safe tokens (e.g. "ChIJ..."). Guard against anything else
// being interpolated into the request.
export function isValidPlaceId(placeId: string): boolean {
  return /^[A-Za-z0-9_-]{6,512}$/.test(placeId);
}

export type PlaceSearchResult = {
  placeId: string;
  name: string;
  address: string | null;
  rating: number | null;
  userRatingsTotal: number | null;
};

export type RawReview = {
  reviewKey: string;
  authorName: string;
  authorPhotoUrl: string | null;
  authorUri: string | null;
  rating: number;
  text: string | null;
  relativeTime: string | null;
  publishTime: string | null;
  language: string | null;
};

export type PlaceDetails = {
  placeId: string;
  name: string;
  address: string | null;
  rating: number | null;
  userRatingsTotal: number | null;
  googleMapsUri: string | null;
  reviews: RawReview[];
};

// A result type that distinguishes a genuine API failure from a successful call
// that simply returned no data — only failures should preserve a stale cache.
export type Result<T> = { ok: true; value: T } | { ok: false };
const FAIL = { ok: false } as const;

type LegacySearchResponse = {
  status?: string;
  results?: Array<{
    place_id?: string;
    name?: string;
    formatted_address?: string;
    rating?: number;
    user_ratings_total?: number;
  }>;
};

type LegacyReview = {
  author_name?: string;
  author_url?: string;
  profile_photo_url?: string;
  rating?: number;
  text?: string;
  relative_time_description?: string;
  time?: number;
  language?: string;
};

type LegacyDetailsResponse = {
  status?: string;
  result?: {
    place_id?: string;
    name?: string;
    formatted_address?: string;
    rating?: number;
    user_ratings_total?: number;
    url?: string;
    reviews?: LegacyReview[];
  };
};

export async function searchPlaces(query: string): Promise<Result<PlaceSearchResult[]>> {
  if (!API_KEY) return FAIL;
  try {
    const url = `${TEXT_SEARCH_URL}?query=${encodeURIComponent(query)}&key=${API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return FAIL;
    const data = (await res.json()) as LegacySearchResponse;

    // ZERO_RESULTS is a successful, empty search; only other non-OK statuses are
    // genuine failures (REQUEST_DENIED, OVER_QUERY_LIMIT, etc.).
    if (data.status === "ZERO_RESULTS") return { ok: true, value: [] };
    if (data.status !== "OK") return FAIL;

    const places = (data.results ?? [])
      .filter((p) => p.place_id)
      .slice(0, 8)
      .map((p) => ({
        placeId: p.place_id as string,
        name: p.name ?? "Unknown place",
        address: p.formatted_address ?? null,
        rating: p.rating ?? null,
        userRatingsTotal: p.user_ratings_total ?? null,
      }));
    return { ok: true, value: places };
  } catch {
    return FAIL;
  }
}

export async function fetchPlaceDetails(placeId: string): Promise<Result<PlaceDetails>> {
  if (!API_KEY || !isValidPlaceId(placeId)) return FAIL;
  try {
    const fields = "place_id,name,formatted_address,rating,user_ratings_total,url,reviews";
    const url = `${DETAILS_URL}?place_id=${encodeURIComponent(
      placeId
    )}&fields=${fields}&reviews_sort=most_relevant&key=${API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return FAIL;
    const data = (await res.json()) as LegacyDetailsResponse;
    if (data.status !== "OK" || !data.result) return FAIL;

    const r = data.result;
    const reviews: RawReview[] = (r.reviews ?? [])
      .map((rv, i) => ({
        reviewKey: rv.author_url ?? (rv.time ? String(rv.time) : `review_${i}`),
        authorName: rv.author_name ?? "Google user",
        authorPhotoUrl: rv.profile_photo_url ?? null,
        authorUri: rv.author_url ?? null,
        rating: typeof rv.rating === "number" ? Math.round(rv.rating) : 0,
        text: rv.text && rv.text.trim().length > 0 ? rv.text : null,
        relativeTime: rv.relative_time_description ?? null,
        publishTime: rv.time ? new Date(rv.time * 1000).toISOString() : null,
        language: rv.language ?? null,
      }))
      .filter((rv) => rv.rating > 0);

    return {
      ok: true,
      value: {
        placeId: r.place_id ?? placeId,
        name: r.name ?? "Unknown place",
        address: r.formatted_address ?? null,
        rating: r.rating ?? null,
        userRatingsTotal: r.user_ratings_total ?? null,
        googleMapsUri: r.url ?? null,
        reviews,
      },
    };
  } catch {
    return FAIL;
  }
}

// Public "leave a review" deep link for a place id.
export function buildWriteReviewUri(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

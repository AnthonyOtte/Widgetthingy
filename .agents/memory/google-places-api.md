---
name: Google Places API version
description: Which Google Places API surface the project's GOOGLE_PLACES_API_KEY can actually call
---

# Google Places API — use the LEGACY surface

The project's `GOOGLE_PLACES_API_KEY` only has the **legacy** Places API enabled
(`maps.googleapis.com/maps/api/place/...`). The **Places API (New)**
(`places.googleapis.com/v1/...`) returns HTTP 403 `API_KEY_SERVICE_BLOCKED`.

**Why:** The key/project (Google Cloud project 20185424463) has only the legacy
service enabled; the New API service is not authorized for this key.

**How to apply:** In `artifacts/api-server/src/lib/google.ts` use the legacy
endpoints: `textsearch/json` (search) and `details/json` (rating, count, up to 5
reviews). Legacy reviews are `author_name`, `profile_photo_url`, `author_url`,
`rating`, `text`, `relative_time_description`, `time` (unix secs), `language`;
details also returns `url` (Google Maps link). If New-API features are ever
needed, the user must enable "Places API (New)" in their Google Cloud Console
first — the agent cannot enable it.

---
name: Widget ownership model
description: How multi-tenant widget ownership is enforced across the API and frontend
---

## Rule
`widgets.user_id` (nullable text) is the ownership column. All widget-management
routes are gated by `requireUser` middleware (validates auth-kit `session_token`
cookie, attaches `req.userId`). Every handler that touches a specific widget
does `AND(eq(widgetsTable.id, id), eq(widgetsTable.userId, userId))` — returning
404 on mismatch rather than 403 to avoid confirming whether the widget exists.

**Why:** 403 leaks widget existence, enabling enumeration of other tenants'
widget IDs (nanoid, but still). 404 on both "not found" and "wrong owner" is the
safe uniform response.

**How to apply:**
- New widget sub-resource routes (google, linkedin, tiktok, posts) should use
  the same `assertOwned(widgetId, userId, res)` helper pattern from sources.ts.
- `requireUser` is in `src/middleware/requireUser.ts`; it exports `AuthedRequest`
  type for `(req as AuthedRequest).userId` access.
- Legacy widgets (NULL user_id) are invisible to all users — intentional for now.
- The public `/feed` endpoint is NOT gated by requireUser (stays open for embeds).
- Frontend gate: `UserGate` component (src/components/UserGate.tsx) redirects to
  `/login` if fetchCurrentUser() returns null; wraps the AdminApp route tree.

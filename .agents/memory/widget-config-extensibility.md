---
name: Widget display-config extensibility
description: How to add a new display-config field to the Instagram widget without touching codegen or schemas
---

# Adding a new widget display-config field

The widget config is stored as a raw JSONB blob: `PUT /widgets/:id/config` saves
`req.body` verbatim (no strict Zod validation, no field stripping), and every admin
editor section takes `config: any` with a dot-path `onChange(path, value)` setter.

**Why:** this means new display-config fields need NO OpenAPI/`lib/api-zod` codegen
change and NO DB migration. The generated types only matter for API request/response
shapes, not the config blob.

**How to apply — three touchpoints for any new field (e.g. `sliderSettings.arrowStyle`):**
1. Add a sensible default in `defaultInstagramConfig()` in
   `artifacts/api-server/src/routes/widgets.ts` (so new widgets get it).
2. Add a control in the relevant admin editor under
   `artifacts/admin/src/pages/editor/` (StyleSection / LayoutSection / PostSection),
   wired via the dot-path setter. Deep paths work (`layout.sliderSettings.x`,
   `header.showFollowButton`).
3. Read it in `artifacts/widget/src/widget.ts` with a nullish fallback, and extend
   the inline `InstagramConfig` type there. Then rebuild:
   `pnpm --filter @workspace/widget run build` (auto-syncs to
   `artifacts/api-server/widget-bundle/widget.js`); restart the API Server workflow.

Always use `x !== false` / `?? default` fallbacks so legacy configs missing the field
keep working. There is no Instagram "Header" editor tab — header-scoped toggles (like
the follow button) are surfaced from the Post tab.

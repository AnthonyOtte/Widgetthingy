---
name: Widget preview isolation
description: Why in-app previews of the embeddable widget must use an isolated iframe rather than injecting widget.js into the live DOM
---

# Previewing the embeddable widget inside the admin

Any admin surface that wants to show a live preview of the embeddable widget must
render it inside an **isolated iframe** (e.g. `<iframe srcDoc="...<script src=
'${origin}/api/widget.js' data-widget-id='...'></script>...">`), keyed so it
remounts when the user saves. Do not inject the widget `<script>` into the admin's
own DOM.

**Why:**
- The merged widget bundle's `init()` runs `document.querySelectorAll("script[data-widget-id]")`
  across the **whole document** and is **not idempotent** — injecting into the live
  DOM lets it re-scan/re-render unrelated widgets and can double-`attachShadow` on a
  reused container. React 18 StrictMode's double-invoked effects make this worse.
- An iframe gives each preview its own document, so the scan sees exactly one script.
- The bundle derives its API base from `document.currentScript.src` by stripping
  `/api/widget.js`. A real `<script src="${origin}/api/widget.js">` inside the iframe
  yields `API_BASE = origin`, so feed fetches go to `${origin}/api/widgets/:id/feed`
  same-origin (proxied) — works in both dev and deployed. (A *dynamically injected*
  script has `currentScript === null`, falling back to relative URLs, which also works
  but loses isolation.)

**How to apply:**
- All three editors (Instagram, Google Reviews, LinkedIn) now share one preview:
  `editor/WidgetPreview.tsx` (`WidgetPreviewPanel` = chrome + iframe). There are no
  per-type mock React previews anymore — add new widget types to this shared panel,
  do not hand-build a mock.
- Each editor owns a `previewKey` state bumped in the publish `onSuccess` so the
  iframe remounts on save and shows the just-published config.
- Do not edit `artifacts/widget/src/widget.ts` to "fix" idempotency — it is
  owned/merged separately; isolate at the preview layer instead.

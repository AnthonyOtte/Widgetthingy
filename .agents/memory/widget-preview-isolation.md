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

**Live (dirty) preview without publishing:**
- The bundle ALWAYS renders from the `config` field of the `/api/widgets/:id/feed`
  response (the SAVED config). To reflect unsaved edits without touching the bundle,
  the editors pass their live `activeConfig` to `WidgetPreviewPanel` (`config` prop).
  The panel debounces it (~350ms) and the iframe `srcDoc` injects a tiny `fetch`
  interceptor **before** widget.js that rewrites only `d.config` on feed responses to
  the override. Real items/meta still come from the API; layout/style/header reflect
  the edit. **Why:** can't edit widget.ts and it isn't idempotent; intercepting fetch
  inside the isolated iframe is the only place to override config.
- The iframe remounts on a key combining `previewKey` + a hash of the debounced
  override JSON, so a "Loading…" re-render happens per settled edit (acceptable).
  Guard: only override when config is a non-empty object (initial `{}` ⇒ no override,
  use saved config). Escape `<` in the embedded JSON to avoid `</script>` breakout.

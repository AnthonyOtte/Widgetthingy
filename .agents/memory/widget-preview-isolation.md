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

**Live (dirty) preview without publishing — flash-free in-place updates:**
- The bundle ALWAYS renders from the `config` field of the `/api/widgets/:id/feed`
  response (the SAVED config). To reflect unsaved edits without touching the bundle,
  the editors pass their live `activeConfig` to `WidgetPreviewPanel` (`config` prop),
  which debounces it (~350ms) and forwards to `WidgetPreview`.
- The iframe `srcDoc` is **stable per mount** — keyed (`key`) and memoized only on
  `widgetId` + `previewKey`, NOT on the config. It must not change when config
  changes, or React reloads the iframe (refetch + flash). Config-at-mount is embedded
  as the initial override; later edits are pushed in via `postMessage`
  (`{type:"preview-config", config}`), plus a re-post on iframe `onLoad` to cover the
  pre-listener race. Only push when the plain JSON differs (`lastSentRef`).
- The injected controller: (1) fetches the widget bundle **text once** and caches the
  first feed response (keyed by URL minus query, so paginated Load More still hits the
  network); (2) a `fetch` interceptor serves the cached feed and rewrites only
  `out.config` to the override (no network on edits); (3) on each `preview-config`
  message it re-runs the cached bundle text via an inline `<script>` into an
  off-screen `.preview-stage`, then swaps it in and removes the previous stage +
  `.instawidget-popup-host`. Because the feed resolves from cache (microtask, before
  paint) and the new stage is `display:none` until ready, there is **no "Loading…"
  flash, no blank frame, no iframe remount, and no refetch**. Verified: N edits ⇒ 1
  network feed fetch, 1 live stage.
- The inline bundle re-run has `currentScript===null` ⇒ `API_BASE=""` ⇒ relative
  `/api/...` feed URL, which resolves against the parent base in `about:srcdoc` (works
  same-origin/proxied).
- **srcdoc gotcha:** inside an `about:srcdoc` iframe `window.location.origin === "null"`
  (string). So the controller's `WIDGET_JS` bundle URL must NOT be built from the
  iframe's own `window.location.origin` — that yields `null/api/widget.js`, which the
  browser treats as a *relative* URL, resolves to `/null/api/widget.js`, and the admin
  SPA fallback serves `index.html` (200, text/html). The bundle never loads and the
  preview is silently blank (no error — fetch "succeeds"). Inject the origin as a
  literal from the parent (`${JSON.stringify(window.location.origin)}` in `buildSrcDoc`,
  evaluated in the parent React context) instead. Relative `/api/...` from the *bundle*
  still works because it resolves against the parent base URL; only an origin-prefixed
  URL is affected. Strip stale `<head>` `<style>` (not `#preview-base`) each
  render so removed Google/LinkedIn `customCss` doesn't linger (Instagram CSS lives in
  shadow DOM inside the stage, removed with it).
- Guards: only override when config is a non-empty object (initial `{}` ⇒ no override,
  use saved config). Escape `<` in the embedded initial JSON to avoid `</script>`
  breakout. `previewKey` bump on publish remounts the iframe for a clean saved render.

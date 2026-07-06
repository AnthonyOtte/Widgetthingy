import { useEffect, useMemo, useRef, useState } from "react";

// Renders the REAL embedded widget inside an isolated iframe, exactly as a
// customer embeds it on their own page (a /api/widget.js bundle). The iframe
// sandboxes the widget from the admin DOM and React's lifecycle, so the bundle's
// whole-document script scan only ever sees this one widget.
//
// Live (unpublished) preview: the bundle always renders from the `config` field
// of the /api/widgets/:id/feed response (the SAVED config). To reflect in-progress
// edits without publishing — and WITHOUT touching the widget bundle (see
// .agents/memory/widget-preview-isolation.md) — a tiny controller inside the iframe:
//   1. Fetches the widget bundle text ONCE and caches the first feed response.
//   2. Intercepts feed fetches and rewrites only `config` to the live override.
//   3. On each config edit (posted in via postMessage) it re-runs the bundle in
//      place using the cached feed + bundle text — no network round-trip, and the
//      freshly built widget is rendered off-screen then swapped in, so there is no
//      "Loading…" flash and no iframe remount. Real items/meta come from the API
//      once; only layout/style/header config changes on edits.
//
// The iframe only remounts on `previewKey` (bumped on save), guaranteeing a clean
// re-render of the just-published configuration.
//
// Shared by every editor (Instagram, Google Reviews, LinkedIn) so all widget
// types preview the exact same code visitors run. Do NOT add per-type mock
// previews — see .agents/memory/widget-preview-isolation.md.

function isNonEmptyConfig(config: unknown): config is Record<string, unknown> {
  return (
    !!config &&
    typeof config === "object" &&
    !Array.isArray(config) &&
    Object.keys(config as object).length > 0
  );
}

// Plain JSON of the override config (or null when empty), used to detect real
// changes so we only push an update into the iframe when the config differs.
function plainJson(config: unknown): string | null {
  const o = isNonEmptyConfig(config) ? config : null;
  return o ? JSON.stringify(o) : null;
}

// The controller injected into the iframe before anything else. It owns the
// fetch interceptor, the one-time bundle/feed caching, and the flash-free
// re-render-on-message loop. `initialOverride` is the config captured at mount.
function buildSrcDoc(widgetId: string, initialOverride: string | null, cacheBust: number): string {
  const controller = `
(function(){
  var WIDGET_ID = ${JSON.stringify(widgetId)};
  // The origin is injected from the parent document, NOT read here: inside an
  // about:srcdoc iframe window.location.origin is "null", which would make the
  // bundle URL resolve to the admin SPA fallback (index.html) and silently render
  // nothing. Cache-bust the bundle per mount so the preview always runs the latest
  // widget build (the bundle has a 1h max-age for customer embeds; the admin
  // preview must reflect fixes immediately). Customer <script> tags are unaffected.
  var WIDGET_JS = ${JSON.stringify(window.location.origin)} + "/api/widget.js?t=" + ${JSON.stringify(String(cacheBust))};
  var override = ${initialOverride != null ? initialOverride : "null"};
  var cache = {};
  var bundleText = null;
  var realFetch = window.fetch.bind(window);

  function isFeedUrl(u){ return u.indexOf("/feed") !== -1 && u.indexOf("/api/widgets/") !== -1; }
  function feedKey(u){ var i = u.indexOf("?"); return i === -1 ? u : u.slice(0, i); }

  function makeResponse(d){
    var out = JSON.parse(JSON.stringify(d));
    if (override && typeof override === "object") out.config = override;
    return new Response(JSON.stringify(out), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  // Serve the first feed page from cache on later renders (config edits) so the
  // network is hit once. Paginated Load More requests (with a query string) still
  // go to the network, with the override applied.
  window.fetch = function(){
    var a = arguments;
    var u = typeof a[0] === "string" ? a[0] : (a[0] && a[0].url) || "";
    if (isFeedUrl(u)) {
      var k = feedKey(u);
      if (cache[k]) return Promise.resolve(makeResponse(cache[k]));
      return realFetch.apply(this, a).then(function(r){
        return r.clone().json().then(function(d){ cache[k] = d; return makeResponse(d); }).catch(function(){ return r; });
      });
    }
    return realFetch.apply(this, a);
  };

  // Drop styles the bundle appended to <head> on the previous render (Instagram
  // keeps its CSS in shadow DOM, but Google/LinkedIn customCss lands in <head>),
  // so removed CSS rules don't linger when re-rendering.
  function clearWidgetStyles(){
    var styles = document.head.querySelectorAll("style:not(#preview-base)");
    for (var i = 0; i < styles.length; i++) styles[i].remove();
  }

  // Re-run the bundle into an off-screen stage, then swap it in and remove the
  // previous one. Because the feed is served from cache the loader -> content
  // transition happens before paint, and the stage is hidden until ready, so the
  // visible widget never flashes a loading state or a blank frame.
  function render(){
    var stale = [].slice.call(document.querySelectorAll(".preview-stage"));
    var stalePopups = [].slice.call(document.querySelectorAll(".instawidget-popup-host"));
    var oldMarkers = [].slice.call(document.querySelectorAll("script[data-widget-id]"));
    for (var i = 0; i < oldMarkers.length; i++) oldMarkers[i].remove();
    clearWidgetStyles();

    var stage = document.createElement("div");
    stage.className = "preview-stage";
    stage.style.display = "none";
    var marker = document.createElement("script");
    marker.setAttribute("data-widget-id", WIDGET_ID);
    stage.appendChild(marker);
    document.body.appendChild(stage);

    var run = document.createElement("script");
    run.textContent = bundleText;
    document.body.appendChild(run);

    setTimeout(function(){
      stage.style.display = "";
      for (var j = 0; j < stale.length; j++) stale[j].remove();
      for (var k = 0; k < stalePopups.length; k++) stalePopups[k].remove();
      run.remove();
    }, 0);
  }

  window.addEventListener("message", function(e){
    var msg = e.data;
    if (!msg || msg.type !== "preview-config") return;
    var c = msg.config;
    override = (c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length) ? c : null;
    if (bundleText != null) render();
  });

  realFetch(WIDGET_JS)
    .then(function(r){ return r.text(); })
    .then(function(t){ bundleText = t; render(); })
    .catch(function(){
      var d = document.createElement("div");
      d.style.cssText = "text-align:center;padding:20px;color:#e00;font-size:13px;";
      d.textContent = "Failed to load preview.";
      document.body.appendChild(d);
    });
})();
`;
  return `<!doctype html><html><head><meta charset="utf-8"><style id="preview-base">html,body{margin:0;padding:8px;background:#fff;font-family:system-ui,-apple-system,sans-serif;}</style></head><body><script>${controller}<\/script></body></html>`;
}

export function WidgetPreview({
  widgetId,
  previewKey,
  config,
}: {
  widgetId: string;
  previewKey: number;
  config?: unknown;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const configRef = useRef<unknown>(config);
  configRef.current = config;
  // Tracks the last config JSON delivered to the iframe (whether embedded at mount
  // or posted afterwards) so we only push genuine changes.
  const lastSentRef = useRef<string | null>(null);

  // srcDoc is stable for the lifetime of a mount (keyed on widgetId + previewKey),
  // capturing the config at (re)mount as the initial override. Recomputing it on
  // every edit would reload the iframe and re-fetch the feed — exactly the flash
  // we're removing. Edits flow in via postMessage instead.
  const srcDoc = useMemo(() => {
    const j = plainJson(configRef.current);
    lastSentRef.current = j;
    const escaped = j ? j.replace(/</g, "\\u003c") : null;
    // Cache-bust the bundle with a fresh timestamp per (re)mount, NOT previewKey.
    // previewKey starts at 0 and only bumps on save, so reusing it made the browser
    // serve the 1h-max-age cached widget.js — the preview kept running a stale bundle
    // and config-driven changes (e.g. hiding Load More) never took effect until the
    // cache expired. Date.now() guarantees each editor mount fetches the latest build.
    return buildSrcDoc(widgetId, escaped, Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widgetId, previewKey]);

  // Push live config edits into the already-mounted iframe (no remount, no refetch).
  useEffect(() => {
    const j = plainJson(config);
    if (j === lastSentRef.current) return;
    lastSentRef.current = j;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: "preview-config", config: isNonEmptyConfig(config) ? config : null },
      "*"
    );
  }, [config]);

  // Re-deliver the current config once the iframe document has loaded, covering
  // the race where an edit lands before the controller's listener is attached.
  const handleLoad = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: "preview-config",
        config: isNonEmptyConfig(configRef.current) ? configRef.current : null,
      },
      "*"
    );
  };

  return (
    <iframe
      ref={iframeRef}
      key={previewKey}
      title="Live widget preview"
      srcDoc={srcDoc}
      onLoad={handleLoad}
      className="w-full border-0 bg-white"
      style={{ height: "max(440px, calc(100vh - 240px))" }}
    />
  );
}

// The chrome (browser dot bar + framed card) shared across all editors so every
// live preview looks identical. Wraps WidgetPreview and owns the debounce so the
// preview reflects in-progress (dirty) edits a beat after the owner stops typing.
export function WidgetPreviewPanel({
  widgetId,
  previewKey,
  config,
}: {
  widgetId: string;
  previewKey: number;
  config?: unknown;
}) {
  const [debouncedConfig, setDebouncedConfig] = useState<unknown>(config);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedConfig(config), 350);
    return () => clearTimeout(t);
  }, [config]);

  return (
    <div className="bg-white rounded-xl shadow-md border border-border overflow-hidden">
      <div className="px-3 py-2 border-b border-border/60 bg-muted/30 flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
        <span className="ml-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Live widget preview</span>
      </div>
      <div className="p-3 min-h-[220px]">
        <WidgetPreview widgetId={widgetId} previewKey={previewKey} config={debouncedConfig} />
      </div>
    </div>
  );
}

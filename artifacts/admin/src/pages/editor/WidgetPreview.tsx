import { useEffect, useState } from "react";

// Renders the REAL embedded widget inside an isolated iframe, exactly as a
// customer embeds it on their own page: a <script src=".../api/widget.js"
// data-widget-id> tag. The iframe sandboxes the widget from the admin DOM and
// React's lifecycle, so the bundle's whole-document script scan only ever sees
// this one widget. Remounting on previewKey (bumped on save) guarantees a clean
// re-render of the just-published configuration with no leaked state.
//
// Live (unpublished) preview: the bundle always renders from the `config` field
// of the /api/widgets/:id/feed response (the SAVED config). To reflect in-progress
// edits without publishing — and WITHOUT touching the widget bundle (see
// .agents/memory/widget-preview-isolation.md) — we inject a tiny fetch
// interceptor into the iframe BEFORE widget.js that rewrites the feed response's
// `config` to the live dirty config. Real items/meta still come from the API; only
// layout/style/header config is overridden. Debounced + remounted by the panel.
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

// Stable short key from the override JSON so the iframe remounts only when the
// (debounced) config actually changes.
function hashString(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function buildSrcDoc(widgetId: string, overrideJson: string | null): string {
  // Escape "<" so the embedded JSON / regex can't break out of the <script>.
  const patch =
    overrideJson != null
      ? `<script>(function(){var o=${overrideJson};var f=window.fetch;window.fetch=function(){var a=arguments;var u=typeof a[0]==="string"?a[0]:(a[0]&&a[0].url)||"";return f.apply(this,a).then(function(r){if(/\\/api\\/widgets\\/[^/]+\\/feed/.test(u)){return r.clone().json().then(function(d){d.config=o;return new Response(JSON.stringify(d),{status:r.status,statusText:r.statusText,headers:{"Content-Type":"application/json"}});}).catch(function(){return r;});}return r;});};})();<\/script>`
      : "";
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:8px;background:#fff;font-family:system-ui,-apple-system,sans-serif;}</style>${patch}</head><body><script src="${window.location.origin}/api/widget.js" data-widget-id="${widgetId}"></script></body></html>`;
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
  const override = isNonEmptyConfig(config) ? config : null;
  const overrideJson = override
    ? JSON.stringify(override).replace(/</g, "\\u003c")
    : null;

  const remountKey = `${previewKey}:${overrideJson ? hashString(overrideJson) : "saved"}`;
  const srcDoc = buildSrcDoc(widgetId, overrideJson);

  return (
    <iframe
      key={remountKey}
      title="Live widget preview"
      srcDoc={srcDoc}
      className="w-full h-[440px] border-0 bg-white"
    />
  );
}

// The chrome (browser dot bar + framed card) shared across all editors so every
// live preview looks identical. Wraps WidgetPreview and owns the debounce so the
// preview reflects in-progress (dirty) edits a beat after the owner stops typing,
// without remounting on every keystroke.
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

// Renders the REAL embedded widget inside an isolated iframe, exactly as a
// customer embeds it on their own page: a <script src=".../api/widget.js"
// data-widget-id> tag. The iframe sandboxes the widget from the admin DOM and
// React's lifecycle, so the bundle's whole-document script scan only ever sees
// this one widget. Remounting on previewKey (bumped on save) guarantees a clean
// re-render of the just-published configuration with no leaked state.
//
// Shared by every editor (Instagram, Google Reviews, LinkedIn) so all widget
// types preview the exact same code visitors run. Do NOT add per-type mock
// previews — see .agents/memory/widget-preview-isolation.md.
export function WidgetPreview({ widgetId, previewKey }: { widgetId: string; previewKey: number }) {
  const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:8px;background:#fff;font-family:system-ui,-apple-system,sans-serif;}</style></head><body><script src="${window.location.origin}/api/widget.js" data-widget-id="${widgetId}"></script></body></html>`;

  return (
    <iframe
      key={previewKey}
      title="Live widget preview"
      srcDoc={srcDoc}
      className="w-full h-[440px] border-0 bg-white"
    />
  );
}

// The chrome (browser dot bar + framed card) shared across all editors so every
// live preview looks identical. Wraps WidgetPreview.
export function WidgetPreviewPanel({ widgetId, previewKey }: { widgetId: string; previewKey: number }) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-border overflow-hidden">
      <div className="px-3 py-2 border-b border-border/60 bg-muted/30 flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
        <span className="ml-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Live widget preview</span>
      </div>
      <div className="p-3 min-h-[220px]">
        <WidgetPreview widgetId={widgetId} previewKey={previewKey} />
      </div>
    </div>
  );
}

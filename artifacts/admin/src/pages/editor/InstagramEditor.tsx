import { useState, useCallback, useEffect } from "react";
import {
  useGetWidgetConfig,
  useUpdateWidgetConfig,
  getGetWidgetQueryKey,
  getGetWidgetConfigQueryKey,
  type Widget,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout, Settings, Layers, Eye, Palette } from "lucide-react";
import { EditorShell, type EditorTab } from "./EditorShell";
import { SourcesSection } from "./SourcesSection";
import { LayoutSection } from "./LayoutSection";
import { PostSection } from "./PostSection";
import { StyleSection } from "./StyleSection";
import { SettingsSection } from "./SettingsSection";

const TABS: EditorTab[] = [
  { id: "sources", label: "Sources", icon: Layers },
  { id: "layout", label: "Layout", icon: Layout },
  { id: "post", label: "Post", icon: Eye },
  { id: "style", label: "Style", icon: Palette },
  { id: "settings", label: "Settings", icon: Settings },
];

export function InstagramEditor({ widget }: { widget: Widget }) {
  const id = widget.id;
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("sources");
  const [localConfig, setLocalConfig] = useState<any>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  const { data: config } = useGetWidgetConfig(id, {
    query: { enabled: !!id, queryKey: getGetWidgetConfigQueryKey(id) },
  });

  useEffect(() => {
    if (config && localConfig === null) setLocalConfig(config);
  }, [config, localConfig]);

  const updateConfig = useUpdateWidgetConfig();

  const handleConfigChange = useCallback((path: string, value: any) => {
    setLocalConfig((prev: any) => {
      const next = { ...(prev ?? config ?? {}) };
      const parts = path.split(".");
      let obj: any = next;
      for (let i = 0; i < parts.length - 1; i++) {
        obj[parts[i]] = { ...(obj[parts[i]] ?? {}) };
        obj = obj[parts[i]];
      }
      obj[parts[parts.length - 1]] = value;
      return next;
    });
    setIsDirty(true);
    setSaved(false);
  }, [config]);

  const activeConfig = localConfig ?? config ?? {};

  const handlePublish = () => {
    updateConfig.mutate(
      { id, data: activeConfig },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetWidgetConfigQueryKey(id) });
          qc.invalidateQueries({ queryKey: getGetWidgetQueryKey(id) });
          setIsDirty(false);
          setSaved(true);
          setPreviewKey((k) => k + 1);
          setTimeout(() => setSaved(false), 2500);
        },
      }
    );
  };

  const embedCode = `<script src="${window.location.origin}/api/widget.js" data-widget-id="${id}"></script>`;

  return (
    <EditorShell
      widgetName={widget.name}
      typeLabel="Instagram Feed"
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onPublish={handlePublish}
      isPublishing={updateConfig.isPending}
      isDirty={isDirty}
      saved={saved}
      embedCode={embedCode}
      preview={
        <div className="bg-white rounded-xl shadow-md border border-border overflow-hidden">
          <div className="px-3 py-2 border-b border-border/60 bg-muted/30 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
            <span className="ml-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Live widget preview</span>
          </div>
          <div className="p-3 min-h-[220px]">
            <WidgetPreview widgetId={id} previewKey={previewKey} />
          </div>
        </div>
      }
    >
      {activeTab === "sources" && <SourcesSection />}
      {activeTab === "layout" && <LayoutSection config={activeConfig} onChange={handleConfigChange} />}
      {activeTab === "post" && <PostSection config={activeConfig} onChange={handleConfigChange} />}
      {activeTab === "style" && <StyleSection config={activeConfig} onChange={handleConfigChange} />}
      {activeTab === "settings" && <SettingsSection config={activeConfig} onChange={handleConfigChange} widgetId={id} />}
    </EditorShell>
  );
}

// Renders the REAL embedded widget inside an isolated iframe, exactly as a
// customer embeds it on their own page: a <script src=".../api/widget.js"
// data-widget-id> tag. The iframe sandboxes the widget from the admin DOM and
// React's lifecycle, so the bundle's whole-document script scan only ever sees
// this one widget. Remounting on previewKey (bumped on save) guarantees a clean
// re-render of the just-published configuration with no leaked state.
function WidgetPreview({ widgetId, previewKey }: { widgetId: string; previewKey: number }) {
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

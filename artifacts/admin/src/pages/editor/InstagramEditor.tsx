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
import { WidgetPreviewPanel } from "./WidgetPreview";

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

  // When a scrape-based account source is added, Apify runs in the background
  // (~30-60s). Schedule three preview key bumps to auto-refresh the iframe once
  // posts land — without requiring the user to manually reload.
  const handleSourceAdded = useCallback(() => {
    const timers = [
      setTimeout(() => setPreviewKey((k) => k + 1), 30_000),
      setTimeout(() => setPreviewKey((k) => k + 1), 60_000),
      setTimeout(() => setPreviewKey((k) => k + 1), 90_000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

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
      preview={<WidgetPreviewPanel widgetId={id} previewKey={previewKey} config={activeConfig} />}
    >
      {activeTab === "sources" && <SourcesSection onSourceAdded={handleSourceAdded} />}
      {activeTab === "layout" && <LayoutSection config={activeConfig} onChange={handleConfigChange} />}
      {activeTab === "post" && <PostSection config={activeConfig} onChange={handleConfigChange} />}
      {activeTab === "style" && <StyleSection config={activeConfig} onChange={handleConfigChange} />}
      {activeTab === "settings" && <SettingsSection config={activeConfig} onChange={handleConfigChange} widgetId={id} />}
    </EditorShell>
  );
}

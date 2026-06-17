import { useState, useCallback, useEffect } from "react";
import {
  useGetWidgetConfig,
  useUpdateWidgetConfig,
  getGetWidgetQueryKey,
  getGetWidgetConfigQueryKey,
  type Widget,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout, Settings, Layers, SquareStack, Palette } from "lucide-react";
import { EditorShell, type EditorTab } from "./EditorShell";
import { GoogleSourceSection } from "./google/GoogleSourceSection";
import { GoogleLayoutSection } from "./google/GoogleLayoutSection";
import { GoogleCardSection } from "./google/GoogleCardSection";
import { GoogleStyleSection } from "./google/GoogleStyleSection";
import { GoogleSettingsSection } from "./google/GoogleSettingsSection";
import { WidgetPreviewPanel } from "./WidgetPreview";

const TABS: EditorTab[] = [
  { id: "source", label: "Source", icon: Layers },
  { id: "layout", label: "Layout", icon: Layout },
  { id: "card", label: "Card", icon: SquareStack },
  { id: "style", label: "Style", icon: Palette },
  { id: "settings", label: "Settings", icon: Settings },
];

export function GoogleReviewsEditor({ widget }: { widget: Widget }) {
  const id = widget.id;
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("source");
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

  // Sections work against the `google` sub-config; prefix paths automatically.
  const setGoogle = useCallback(
    (path: string, value: any) => handleConfigChange(`google.${path}`, value),
    [handleConfigChange]
  );

  const activeConfig = localConfig ?? config ?? {};
  const g = activeConfig.google ?? {};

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
      typeLabel="Google Reviews"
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
      {activeTab === "source" && <GoogleSourceSection widgetId={id} />}
      {activeTab === "layout" && <GoogleLayoutSection google={g} onChange={setGoogle} />}
      {activeTab === "card" && <GoogleCardSection google={g} onChange={setGoogle} />}
      {activeTab === "style" && <GoogleStyleSection google={g} onChange={setGoogle} />}
      {activeTab === "settings" && <GoogleSettingsSection google={g} onChange={setGoogle} />}
    </EditorShell>
  );
}

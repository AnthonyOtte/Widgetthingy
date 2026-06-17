import { useState, useCallback, useEffect } from "react";
import {
  useGetWidgetConfig,
  useUpdateWidgetConfig,
  getGetWidgetQueryKey,
  getGetWidgetConfigQueryKey,
  type Widget,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout, Settings, Layers, SquareStack, Palette, Heading } from "lucide-react";
import { EditorShell, type EditorTab } from "./EditorShell";
import { LinkedinSourceSection } from "./linkedin/LinkedinSourceSection";
import { LinkedinHeaderSection } from "./linkedin/LinkedinHeaderSection";
import { LinkedinLayoutSection } from "./linkedin/LinkedinLayoutSection";
import { LinkedinPostSection } from "./linkedin/LinkedinPostSection";
import { LinkedinStyleSection } from "./linkedin/LinkedinStyleSection";
import { LinkedinSettingsSection } from "./linkedin/LinkedinSettingsSection";
import { WidgetPreviewPanel } from "./WidgetPreview";

const TABS: EditorTab[] = [
  { id: "source", label: "Source", icon: Layers },
  { id: "header", label: "Header", icon: Heading },
  { id: "layout", label: "Layout", icon: Layout },
  { id: "post", label: "Post", icon: SquareStack },
  { id: "style", label: "Style", icon: Palette },
  { id: "settings", label: "Settings", icon: Settings },
];

export function LinkedinEditor({ widget }: { widget: Widget }) {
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

  // Sections work against the `linkedin` sub-config; prefix paths automatically.
  const setLinkedin = useCallback(
    (path: string, value: any) => handleConfigChange(`linkedin.${path}`, value),
    [handleConfigChange]
  );

  const activeConfig = localConfig ?? config ?? {};
  const l = activeConfig.linkedin ?? {};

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
      typeLabel="LinkedIn Feed"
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
      {activeTab === "source" && <LinkedinSourceSection widgetId={id} />}
      {activeTab === "header" && <LinkedinHeaderSection linkedin={l} onChange={setLinkedin} />}
      {activeTab === "layout" && <LinkedinLayoutSection linkedin={l} onChange={setLinkedin} />}
      {activeTab === "post" && <LinkedinPostSection linkedin={l} onChange={setLinkedin} />}
      {activeTab === "style" && <LinkedinStyleSection linkedin={l} onChange={setLinkedin} />}
      {activeTab === "settings" && <LinkedinSettingsSection linkedin={l} onChange={setLinkedin} />}
    </EditorShell>
  );
}

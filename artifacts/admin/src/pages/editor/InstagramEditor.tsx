import { useState, useCallback, useEffect } from "react";
import {
  useGetWidgetConfig,
  useUpdateWidgetConfig,
  useFetchWidgetPosts,
  getGetWidgetQueryKey,
  getGetWidgetConfigQueryKey,
  getFetchWidgetPostsQueryKey,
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
        <div className="bg-card rounded-xl shadow-md border border-border overflow-hidden">
          <div className="p-4 border-b border-border/50">
            <div className="flex items-center gap-3">
              {widget.accountProfilePic ? (
                <img src={widget.accountProfilePic} className="w-10 h-10 rounded-full object-cover border border-border" alt="" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-muted border border-border flex items-center justify-center text-muted-foreground text-xs">?</div>
              )}
              <div>
                <div className="font-semibold text-sm">{widget.accountUsername ? `@${widget.accountUsername}` : "Not connected"}</div>
                {activeConfig.layout?.feedTitle && (
                  <div className="text-xs text-muted-foreground">{activeConfig.layout.feedTitle}</div>
                )}
              </div>
            </div>
          </div>
          <PreviewGrid key={previewKey} widgetId={id} config={activeConfig} />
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

function PreviewGrid({ widgetId, config }: { widgetId: string; config: any }) {
  const { data, isLoading } = useFetchWidgetPosts(widgetId, { query: { enabled: !!widgetId, queryKey: getFetchWidgetPostsQueryKey(widgetId) } });
  const posts = data?.posts ?? [];
  const cols = config?.layout?.columnsMode === "manual" ? (config?.layout?.columns ?? 3) : 3;
  const rows = config?.layout?.rows ?? 2;
  const maxPosts = cols * rows;
  const displayPosts = posts.slice(0, maxPosts);
  const aspectRatio = config?.post?.aspectRatio === "4:5" ? "aspect-[4/5]" : "aspect-square";

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: maxPosts }).map((_, i) => (
            <div key={i} className={`${aspectRatio} bg-muted animate-pulse rounded-sm`} />
          ))}
        </div>
      </div>
    );
  }

  if (displayPosts.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-muted-foreground">No posts to preview.</p>
        <p className="text-xs text-muted-foreground mt-1">Connect an Instagram account in the Sources tab.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {displayPosts.map((post: any) => (
          <div key={post.id} className={`${aspectRatio} relative overflow-hidden rounded-sm bg-muted group`}>
            {post.mediaUrl && <img src={post.mediaUrl} alt={post.caption ?? ""} className="w-full h-full object-cover" />}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="text-white text-center text-xs p-2">
                {post.likeCount != null && <div>{post.likeCount} likes</div>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

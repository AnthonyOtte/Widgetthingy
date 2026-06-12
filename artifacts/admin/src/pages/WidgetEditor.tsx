import { useState, useCallback } from "react";
import { useParams, Link } from "wouter";
import {
  useGetWidget,
  useGetWidgetConfig,
  useUpdateWidgetConfig,
  useFetchWidgetPosts,
  getGetWidgetQueryKey,
  getGetWidgetConfigQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Save, Layout, Settings, Layers, Eye, Palette, Copy, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SourcesSection } from "./editor/SourcesSection";
import { LayoutSection } from "./editor/LayoutSection";
import { PostSection } from "./editor/PostSection";
import { StyleSection } from "./editor/StyleSection";
import { SettingsSection } from "./editor/SettingsSection";

type Tab = "sources" | "layout" | "post" | "style" | "settings";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "sources", label: "Sources", icon: Layers },
  { id: "layout", label: "Layout", icon: Layout },
  { id: "post", label: "Post", icon: Eye },
  { id: "style", label: "Style", icon: Palette },
  { id: "settings", label: "Settings", icon: Settings },
];

export function WidgetEditor() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("sources");
  const [localConfig, setLocalConfig] = useState<any>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [copied, setCopied] = useState(false);

  const { data: widget, isLoading: widgetLoading } = useGetWidget(id ?? "", {
    query: { enabled: !!id },
  });

  const { data: config, isLoading: configLoading } = useGetWidgetConfig(id ?? "", {
    query: {
      enabled: !!id,
      onSuccess: (data: any) => {
        if (!localConfig) setLocalConfig(data);
      },
    },
  });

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
    if (!id) return;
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

  const handleCopyEmbed = () => {
    navigator.clipboard.writeText(embedCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (widgetLoading || configLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <span className="text-sm text-muted-foreground">Loading editor...</span>
        </div>
      </div>
    );
  }

  if (!widget) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Widget not found.</p>
          <Button asChild variant="outline"><Link href="/">Go back</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden font-sans">
      {/* Sidebar */}
      <div className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col text-sidebar-foreground flex-shrink-0">
        <div className="p-3 border-b border-sidebar-border flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent flex-shrink-0">
            <Link href="/"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex flex-col overflow-hidden min-w-0">
            <span className="text-[10px] text-sidebar-foreground/50 font-semibold uppercase tracking-widest">Widget</span>
            <span className="text-sm font-semibold truncate leading-tight">{widget.name}</span>
          </div>
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          {TABS.map(({ id: tabId, label, icon: Icon }) => (
            <button
              key={tabId}
              onClick={() => setActiveTab(tabId)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === tabId
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              }`}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        {/* Embed code shortcut */}
        <div className="p-3 border-t border-sidebar-border">
          <button
            onClick={handleCopyEmbed}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium bg-sidebar-accent/50 hover:bg-sidebar-accent text-sidebar-foreground/70 hover:text-sidebar-foreground transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy Embed Code"}
          </button>
        </div>
      </div>

      {/* Config Panel */}
      <div className="flex-1 flex flex-col bg-muted/20 border-r border-border min-w-0">
        <div className="h-12 border-b border-border flex items-center justify-between px-5 bg-background flex-shrink-0">
          <h2 className="text-sm font-semibold capitalize text-foreground">
            {TABS.find((t) => t.id === activeTab)?.label}
          </h2>
          <Button
            size="sm"
            onClick={handlePublish}
            disabled={updateConfig.isPending || !isDirty}
            className={`h-7 text-xs transition-all ${saved ? "bg-green-600 hover:bg-green-600" : ""}`}
          >
            {saved ? (
              <><Check className="mr-1.5 h-3.5 w-3.5" /> Saved</>
            ) : updateConfig.isPending ? (
              "Saving..."
            ) : (
              <><Save className="mr-1.5 h-3.5 w-3.5" /> Publish</>
            )}
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <div className="max-w-lg mx-auto">
            {activeTab === "sources" && <SourcesSection />}
            {activeTab === "layout" && <LayoutSection config={activeConfig} onChange={handleConfigChange} />}
            {activeTab === "post" && <PostSection config={activeConfig} onChange={handleConfigChange} />}
            {activeTab === "style" && <StyleSection config={activeConfig} onChange={handleConfigChange} />}
            {activeTab === "settings" && <SettingsSection config={activeConfig} onChange={handleConfigChange} widgetId={id!} />}
          </div>
        </div>
      </div>

      {/* Preview Panel */}
      <div className="w-[440px] flex flex-col bg-muted/40 flex-shrink-0">
        <div className="h-12 border-b border-border/50 flex items-center justify-between px-4 bg-background/60 backdrop-blur flex-shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <Eye className="h-3.5 w-3.5" /> Preview
          </div>
          {isDirty && (
            <span className="text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded-full font-medium">
              Unpublished changes
            </span>
          )}
        </div>
        <div className="flex-1 p-5 overflow-y-auto">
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
            <PreviewGrid key={previewKey} widgetId={id!} config={activeConfig} />
          </div>

          {/* Embed code */}
          <div className="mt-4 p-4 rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Embed Code</span>
              <button
                onClick={handleCopyEmbed}
                className="flex items-center gap-1.5 text-xs text-primary hover:underline"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="text-[10px] font-mono text-muted-foreground bg-muted/50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
              {embedCode}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewGrid({ widgetId, config }: { widgetId: string; config: any }) {
  const { data, isLoading } = useFetchWidgetPosts(widgetId, { query: { enabled: !!widgetId } });
  const posts = data?.posts ?? [];
  const cols = config?.layout?.columnsMode === "manual" ? (config?.layout?.columns ?? 3) : 3;
  const rows = config?.layout?.rows ?? 2;
  const maxPosts = cols * rows;
  const displayPosts = posts.slice(0, maxPosts);
  const aspectRatio = config?.post?.aspectRatio === "4:5" ? "aspect-[4/5]" : "aspect-square";

  if (isLoading) {
    return (
      <div className="p-4">
        <div className={`grid gap-1`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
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
            {post.mediaUrl && (
              <img
                src={post.mediaUrl}
                alt={post.caption ?? ""}
                className="w-full h-full object-cover"
              />
            )}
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

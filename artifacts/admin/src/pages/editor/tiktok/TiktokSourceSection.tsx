import { useState } from "react";
import {
  useListTiktokSources,
  useAddTiktokSource,
  useDeleteTiktokSource,
  useReorderTiktokSources,
  getListTiktokSourcesQueryKey,
  getFetchWidgetTiktokPostsQueryKey,
  getGetWidgetQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, Hash, User, Video, ChevronUp, ChevronDown, GripVertical } from "lucide-react";

type TiktokSourceType = "profile" | "hashtag" | "video";

const TYPE_META: Record<TiktokSourceType, { icon: typeof User; label: string; prefix: string; placeholder: string }> = {
  profile: { icon: User, label: "Profile", prefix: "@", placeholder: "username" },
  hashtag: { icon: Hash, label: "Hashtag", prefix: "#", placeholder: "hashtag" },
  video: { icon: Video, label: "Video", prefix: "", placeholder: "https://www.tiktok.com/@user/video/123…" },
};

export function TiktokSourceSection({ widgetId }: { widgetId: string }) {
  const qc = useQueryClient();
  const { data: sources = [] } = useListTiktokSources(widgetId, {
    query: { enabled: !!widgetId, queryKey: getListTiktokSourcesQueryKey(widgetId) },
  });
  const addSource = useAddTiktokSource();
  const deleteSource = useDeleteTiktokSource();
  const reorderSources = useReorderTiktokSources();

  const [sourceType, setSourceType] = useState<TiktokSourceType>("profile");
  const [sourceValue, setSourceValue] = useState("");
  const [adding, setAdding] = useState(false);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: getListTiktokSourcesQueryKey(widgetId) });
    qc.invalidateQueries({ queryKey: getFetchWidgetTiktokPostsQueryKey(widgetId) });
    qc.invalidateQueries({ queryKey: getGetWidgetQueryKey(widgetId) });
  };

  const handleAdd = () => {
    const raw = sourceValue.trim();
    if (!raw) return;
    // Profile/hashtag: strip a leading @ or #. Video: keep the URL verbatim.
    const value = sourceType === "video" ? raw : raw.replace(/^[@#]/, "");
    addSource.mutate(
      { id: widgetId, data: { type: sourceType, value } },
      {
        onSuccess: () => {
          refresh();
          setSourceValue("");
          setAdding(false);
        },
      }
    );
  };

  const handleRemove = (sourceId: string) => {
    deleteSource.mutate({ id: widgetId, sourceId }, { onSuccess: refresh });
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sources.length) return;
    const ids = sources.map((s) => s.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorderSources.mutate(
      { id: widgetId, data: { sourceIds: ids } },
      { onSuccess: refresh }
    );
  };

  const meta = TYPE_META[sourceType];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-1 uppercase tracking-wider">Content Sources</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Add TikTok profiles, hashtags, or individual videos — content is fetched automatically, no login required.
        </p>

        {sources.length === 0 ? (
          <p className="text-sm text-muted-foreground mb-3">No sources yet. Add a profile, hashtag, or video below to start pulling posts.</p>
        ) : (
          <div className="space-y-2 mb-4">
            {sources.map((source, index) => {
              const sm = TYPE_META[(source.type as TiktokSourceType)] ?? TYPE_META.profile;
              const Icon = sm.icon;
              return (
                <div key={source.id} className="flex items-center gap-2 p-3 rounded-lg border border-border bg-card">
                  <div className="flex flex-col flex-shrink-0 -my-1">
                    <button
                      type="button"
                      aria-label="Move source up"
                      disabled={index === 0 || reorderSources.isPending}
                      onClick={() => handleMove(index, -1)}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:hover:text-muted-foreground transition-colors"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move source down"
                      disabled={index === sources.length - 1 || reorderSources.isPending}
                      onClick={() => handleMove(index, 1)}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:hover:text-muted-foreground transition-colors"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <GripVertical className="h-4 w-4 text-muted-foreground/40 flex-shrink-0" />
                  <div className="flex-shrink-0 w-7 h-7 rounded-md bg-[#fe2c55]/10 flex items-center justify-center">
                    <Icon className="h-3.5 w-3.5 text-[#fe2c55]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-foreground text-sm truncate block">
                      {sm.prefix}{source.value}
                    </span>
                  </div>
                  <Badge variant="secondary" className="text-xs capitalize flex-shrink-0">{source.type}</Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive flex-shrink-0"
                    onClick={() => handleRemove(source.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        {adding ? (
          <div className="space-y-3 p-4 rounded-lg border border-border bg-card">
            <div className="flex gap-2">
              {(["profile", "hashtag", "video"] as const).map((t) => {
                const Icon = TYPE_META[t].icon;
                return (
                  <button
                    key={t}
                    onClick={() => setSourceType(t)}
                    className={`flex-1 py-2 px-3 rounded-md text-sm font-medium border transition-colors ${
                      sourceType === t
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:border-primary/50"
                    }`}
                  >
                    <Icon className="inline h-3.5 w-3.5 mr-1" />
                    {TYPE_META[t].label}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                {meta.prefix && (
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    {meta.prefix}
                  </span>
                )}
                <Input
                  className={meta.prefix ? "pl-7" : ""}
                  placeholder={meta.placeholder}
                  value={sourceValue}
                  onChange={(e) => setSourceValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                  autoFocus
                />
              </div>
              <Button onClick={handleAdd} disabled={!sourceValue.trim() || addSource.isPending}>
                Add
              </Button>
              <Button variant="outline" onClick={() => { setAdding(false); setSourceValue(""); }}>
                Cancel
              </Button>
            </div>
            {addSource.isPending && (
              <p className="text-xs text-muted-foreground">Fetching from TikTok — this can take 30–60 seconds on first load.</p>
            )}
            {addSource.isError && (
              <p className="text-sm text-destructive">
                Could not add the source. Make sure it is public and the Apify token is configured.
              </p>
            )}
          </div>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Source
          </Button>
        )}
      </div>
    </div>
  );
}

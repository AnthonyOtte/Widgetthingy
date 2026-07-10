import { useEffect, useState } from "react";
import { useParams } from "wouter";
import {
  useGetWidget,
  useGetWidgetAccount,
  useListSources,
  useAddSource,
  useRemoveSource,
  useReorderSources,
  getListSourcesQueryKey,
  getGetWidgetQueryKey,
  getGetWidgetAccountQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Trash2, Plus, Hash, User, ExternalLink, ChevronUp, ChevronDown, GripVertical, ChevronDown as ChevronDownIcon } from "lucide-react";

export function SourcesSection({ onSourceAdded }: { onSourceAdded?: (username: string) => void } = {}) {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: widget } = useGetWidget(id!, { query: { enabled: !!id, queryKey: getGetWidgetQueryKey(id!) } });
  const { data: account } = useGetWidgetAccount(id!, { query: { enabled: !!id, queryKey: getGetWidgetAccountQueryKey(id!) } });
  const { data: sources = [] } = useListSources(id!, { query: { enabled: !!id, queryKey: getListSourcesQueryKey(id!) } });
  const addSource = useAddSource();
  const removeSource = useRemoveSource();
  const reorderSources = useReorderSources();

  const [sourceType, setSourceType] = useState<"account" | "hashtag">("account");
  const [sourceValue, setSourceValue] = useState("");
  const [adding, setAdding] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [fetchingUsername, setFetchingUsername] = useState<string | null>(null);

  const handleAdd = () => {
    if (!sourceValue.trim()) return;

    let cleanValue = sourceValue.trim().replace(/^[@#]/, "");
    // Accept a pasted profile URL (e.g. https://instagram.com/name/) by
    // extracting just the handle.
    const urlMatch = cleanValue.match(/instagram\.com\/([^/?#]+)/i);
    if (urlMatch) cleanValue = urlMatch[1];

    if (sourceType === "account" && /\s/.test(cleanValue)) {
      toast({
        variant: "destructive",
        title: "Invalid username",
        description: "Instagram usernames can't contain spaces. Enter the exact @handle, not the account's display name.",
      });
      return;
    }

    addSource.mutate(
      { id: id!, data: { type: sourceType, value: cleanValue } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListSourcesQueryKey(id!) });
          setSourceValue("");
          setAdding(false);
          if (sourceType === "account" && !account) {
            setFetchingUsername(cleanValue);
            onSourceAdded?.(cleanValue);
          }
        },
        onError: (error: unknown) => {
          const message =
            error && typeof error === "object" && "message" in error && typeof (error as { message?: unknown }).message === "string"
              ? (error as { message: string }).message
              : "Could not add this source. Please try again.";
          toast({
            variant: "destructive",
            title: "Couldn't add source",
            description: message,
          });
        },
      }
    );
  };

  const handleRemove = (sourceId: string) => {
    removeSource.mutate(
      { id: id!, sourceId },
      { onSuccess: () => qc.invalidateQueries({ queryKey: getListSourcesQueryKey(id!) }) }
    );
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sources.length) return;
    const ids = sources.map((s) => s.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorderSources.mutate(
      { id: id!, data: { sourceIds: ids } },
      { onSuccess: () => qc.invalidateQueries({ queryKey: getListSourcesQueryKey(id!) }) }
    );
  };

  const authUrl = `/api/auth/instagram/${id}`;
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshAccount = () => {
    qc.invalidateQueries({ queryKey: getGetWidgetAccountQueryKey(id!) });
    qc.invalidateQueries({ queryKey: getGetWidgetQueryKey(id!) });
  };

  const [popupRef, setPopupRef] = useState<Window | null>(null);

  const handleConnect = () => {
    setAuthError(null);
    const w = 600;
    const h = 700;
    const left = window.screenX + (window.outerWidth - w) / 2;
    const top = window.screenY + (window.outerHeight - h) / 2;
    const popup = window.open(
      authUrl,
      "instagram_auth",
      `width=${w},height=${h},left=${left},top=${top}`
    );

    if (!popup) {
      setAuthError("Popup was blocked. Please allow popups for this site and try again.");
      return;
    }

    setPopupRef(popup);

    const poll = setInterval(() => {
      if (popup.closed) {
        clearInterval(poll);
        setPopupRef(null);
        refreshAccount();
      }
    }, 500);
  };

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef && event.source !== popupRef) return;
      const data = event.data;
      if (!data || typeof data !== "object" || data.type !== "instagram-auth") return;
      if (data.status === "success") {
        setAuthError(null);
        refreshAccount();
      } else if (data.status === "error") {
        setAuthError(
          typeof data.reason === "string" && data.reason
            ? `Connection failed: ${data.reason}`
            : "Connection failed."
        );
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, popupRef]);

  return (
    <div className="space-y-6">
      {/* Sources — no login required */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-1 uppercase tracking-wider">Content Sources</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Add any public Instagram username — posts are fetched automatically, no login required.
        </p>

        {fetchingUsername && (
          <div className="mb-3 flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
            <span className="mt-0.5 shrink-0 h-3 w-3 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
            <span>
              Fetching posts from <span className="font-semibold">@{fetchingUsername}</span>. This takes 30–60 seconds on first load — the preview will refresh automatically.
            </span>
          </div>
        )}

        {sources.length === 0 ? (
          <p className="text-sm text-muted-foreground mb-3">No sources yet. Add a username below to start pulling posts.</p>
        ) : (
          <div className="space-y-2 mb-4">
            {sources.map((source, index) => (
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
                <div className="flex-shrink-0 w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
                  {source.type === "account" ? (
                    <User className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Hash className="h-3.5 w-3.5 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-foreground text-sm">
                    {source.type === "account" ? "@" : "#"}{source.value}
                  </span>
                  <Badge variant="secondary" className="ml-2 text-xs capitalize">{source.type}</Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => handleRemove(source.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {adding ? (
          <div className="space-y-3 p-4 rounded-lg border border-border bg-card">
            <div className="flex gap-2">
              {(["account", "hashtag"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setSourceType(t)}
                  className={`flex-1 py-2 px-3 rounded-md text-sm font-medium border transition-colors ${
                    sourceType === t
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:border-primary/50"
                  }`}
                >
                  {t === "account" ? <><User className="inline h-3.5 w-3.5 mr-1" />Username</> : <><Hash className="inline h-3.5 w-3.5 mr-1" />Hashtag</>}
                </button>
              ))}
            </div>
            {sourceType === "hashtag" && (
              <p className="text-xs text-muted-foreground bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                Hashtag sources require an Instagram account to be connected below.
              </p>
            )}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  {sourceType === "account" ? "@" : "#"}
                </span>
                <Input
                  className="pl-7"
                  placeholder={sourceType === "account" ? "username" : "hashtag"}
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
          </div>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Source
          </Button>
        )}
      </div>

      <Separator />

      {/* Connected OAuth account — shown if present, otherwise optional toggle */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-1 uppercase tracking-wider">
          Connected Account
          <Badge variant="outline" className="ml-2 text-xs font-normal normal-case tracking-normal">Optional</Badge>
        </h3>

        {account ? (
          <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card">
            {account.profilePicUrl && (
              <img
                src={account.profilePicUrl}
                alt={account.username}
                className="w-12 h-12 rounded-full object-cover border border-border"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-foreground">@{account.username}</div>
              {account.displayName && <div className="text-sm text-muted-foreground">{account.displayName}</div>}
              <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                {account.followerCount != null && <span>{account.followerCount.toLocaleString()} followers</span>}
                {account.postCount != null && <span>{account.postCount} posts</span>}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handleConnect}>
              Reconnect
            </Button>
          </div>
        ) : (
          <div>
            <p className="text-xs text-muted-foreground mb-2">
              Connecting your own Instagram account enables hashtag sources and lets you embed private posts.
            </p>
            <button
              type="button"
              onClick={() => setShowConnect(!showConnect)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform ${showConnect ? "rotate-180" : ""}`}
              />
              {showConnect ? "Hide" : "Connect an Instagram account"}
            </button>
            {showConnect && (
              <div className="mt-3 p-4 rounded-lg border border-dashed border-border bg-muted/30 space-y-3">
                <Button onClick={handleConnect} variant="outline">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Sign in with Instagram
                </Button>
                {authError && (
                  <p className="text-sm text-destructive">{authError}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

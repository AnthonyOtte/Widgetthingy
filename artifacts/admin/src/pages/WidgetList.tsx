import { useListWidgets, useCreateWidget, useDeleteWidget, useLogout, getGetAuthSessionQueryKey } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Plus, Settings2, Trash2, Code2, Instagram, Star, MapPin, LayoutGrid, LogOut, Linkedin, Users, Check, Music2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListWidgetsQueryKey } from "@workspace/api-client-react";
import { buildEmbedCode } from "@/lib/embed";

type WidgetKind = "instagram" | "google_reviews" | "linkedin" | "tiktok";

const TYPE_META: Record<WidgetKind, { label: string; icon: typeof Instagram; placeholder: string }> = {
  instagram: { label: "Instagram", icon: Instagram, placeholder: "e.g., Homepage Footer Feed" },
  google_reviews: { label: "Google Reviews", icon: Star, placeholder: "e.g., Homepage Testimonials" },
  linkedin: { label: "LinkedIn", icon: Linkedin, placeholder: "e.g., Company Updates Feed" },
  tiktok: { label: "TikTok", icon: Music2, placeholder: "e.g., Latest TikToks" },
};

export function WidgetList() {
  const { data: widgets, isLoading } = useListWidgets();
  const [_, setLocation] = useLocation();
  const createWidget = useCreateWidget();
  const deleteWidget = useDeleteWidget();
  const logout = useLogout();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        // Drop all cached data and re-check the session, which now resolves to
        // unauthenticated and returns the user to the login screen.
        queryClient.clear();
        queryClient.invalidateQueries({ queryKey: getGetAuthSessionQueryKey() });
      },
    });
  };

  const [newWidgetName, setNewWidgetName] = useState("");
  const [newWidgetType, setNewWidgetType] = useState<WidgetKind>("instagram");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null);

  const handleCreate = () => {
    if (!newWidgetName.trim()) return;
    createWidget.mutate(
      { data: { name: newWidgetName, type: newWidgetType } },
      {
        onSuccess: (newWidget) => {
          queryClient.invalidateQueries({ queryKey: getListWidgetsQueryKey() });
          setIsCreateOpen(false);
          setNewWidgetName("");
          setNewWidgetType("instagram");
          setLocation(`/widgets/${newWidget.id}`);
        },
      }
    );
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this widget?")) return;
    deleteWidget.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWidgetsQueryKey() });
        },
      }
    );
  };

  const handleCopyEmbed = async (widgetId: string) => {
    const code = buildEmbedCode(widgetId);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        // Fallback for non-secure contexts / older browsers without the async
        // Clipboard API.
        const ta = document.createElement("textarea");
        ta.value = code;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (!ok) throw new Error("copy command rejected");
      }
      setCopiedId(widgetId);
      setTimeout(() => setCopiedId((c) => (c === widgetId ? null : c)), 2000);
    } catch {
      setCopyFailedId(widgetId);
      setTimeout(() => setCopyFailedId((c) => (c === widgetId ? null : c)), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Widgets</h1>
            <p className="text-muted-foreground mt-1 text-sm">Manage and configure your embeddable Instagram feeds and Google reviews.</p>
          </div>

          <div className="flex items-center gap-2">
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" /> Create New Widget
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Widget</DialogTitle>
                <DialogDescription>Choose a widget type and give it a memorable name.</DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(TYPE_META) as WidgetKind[]).map((kind) => {
                    const meta = TYPE_META[kind];
                    const Icon = meta.icon;
                    const selected = newWidgetType === kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setNewWidgetType(kind)}
                        className={`flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                          selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/50 hover:bg-muted/50"
                        }`}
                      >
                        <Icon className={`h-6 w-6 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                        <span className={`text-sm font-medium ${selected ? "text-foreground" : "text-muted-foreground"}`}>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
                <Input
                  placeholder={TYPE_META[newWidgetType].placeholder}
                  value={newWidgetName}
                  onChange={(e) => setNewWidgetName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={!newWidgetName.trim() || createWidget.isPending}>
                  {createWidget.isPending ? "Creating..." : "Create Widget"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={logout.isPending}
            title="Sign out"
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <Skeleton className="h-6 w-1/2 mb-2" />
                  <Skeleton className="h-4 w-1/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : widgets?.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-12 border-dashed">
            <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <LayoutGrid className="h-8 w-8 text-muted-foreground" />
            </div>
            <CardTitle className="mb-2">No widgets yet</CardTitle>
            <CardDescription className="mb-6 text-center max-w-sm">
              Create your first widget to get started. Display an Instagram feed or your Google reviews — configure layout, colors, and content.
            </CardDescription>
            <Button onClick={() => setIsCreateOpen(true)}>Create your first widget</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {widgets?.map((widget) => {
              const kind: WidgetKind =
                widget.type === "google_reviews"
                  ? "google_reviews"
                  : widget.type === "linkedin"
                  ? "linkedin"
                  : widget.type === "tiktok"
                  ? "tiktok"
                  : "instagram";
              const meta = TYPE_META[kind];
              const TypeIcon = meta.icon;
              return (
                <Card key={widget.id} className="group hover:border-primary/50 transition-colors flex flex-col">
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-start mb-2">
                      <CardTitle className="text-xl truncate" title={widget.name}>
                        {widget.name}
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive -mt-1 -mr-2"
                        onClick={() => handleDelete(widget.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="gap-1 font-normal">
                        <TypeIcon className="h-3 w-3" /> {meta.label}
                      </Badge>
                      <CardDescription className="text-xs">
                        Created {new Date(widget.createdAt).toLocaleDateString()}
                      </CardDescription>
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 pb-4">
                    <div className="bg-muted/50 rounded-md p-3 flex items-center gap-3">
                      {kind === "google_reviews" ? (
                        widget.placeConnected ? (
                          <>
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center border border-border flex-shrink-0">
                              <MapPin className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex flex-col overflow-hidden">
                              <span className="text-sm font-medium text-foreground truncate">{widget.placeName}</span>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                {widget.placeRating != null && (
                                  <span className="flex items-center gap-0.5 text-foreground font-medium">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {widget.placeRating.toFixed(1)}
                                  </span>
                                )}
                                {widget.placeReviewCount != null && <span>· {widget.placeReviewCount.toLocaleString()} reviews</span>}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center border border-border flex-shrink-0">
                              <MapPin className="h-5 w-5 text-muted-foreground opacity-50" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-muted-foreground">No place connected</span>
                              <span className="text-xs text-muted-foreground">Add a business to start</span>
                            </div>
                          </>
                        )
                      ) : kind === "linkedin" ? (
                        widget.linkedinConnected ? (
                          <>
                            <div className="h-10 w-10 rounded-lg bg-[#0a66c2]/10 flex items-center justify-center border border-border flex-shrink-0 overflow-hidden">
                              {widget.linkedinLogoUrl ? (
                                <img src={widget.linkedinLogoUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <Linkedin className="h-5 w-5 text-[#0a66c2]" />
                              )}
                            </div>
                            <div className="flex flex-col overflow-hidden">
                              <span className="text-sm font-medium text-foreground truncate">{widget.linkedinName}</span>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                {widget.linkedinFollowerCount != null ? (
                                  <span className="flex items-center gap-1">
                                    <Users className="h-3 w-3" /> {widget.linkedinFollowerCount.toLocaleString()} followers
                                  </span>
                                ) : (
                                  <span className="text-green-600 font-medium">Connected</span>
                                )}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center border border-border flex-shrink-0">
                              <Linkedin className="h-5 w-5 text-muted-foreground opacity-50" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-muted-foreground">No profile connected</span>
                              <span className="text-xs text-muted-foreground">Add a LinkedIn URL to start</span>
                            </div>
                          </>
                        )
                      ) : kind === "tiktok" ? (
                        widget.tiktokConnected ? (
                          <>
                            <div className="h-10 w-10 rounded-lg bg-[#fe2c55]/10 flex items-center justify-center border border-border flex-shrink-0 overflow-hidden">
                              {widget.tiktokAvatarUrl ? (
                                <img src={widget.tiktokAvatarUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <Music2 className="h-5 w-5 text-[#fe2c55]" />
                              )}
                            </div>
                            <div className="flex flex-col overflow-hidden">
                              <span className="text-sm font-medium text-foreground truncate">
                                {widget.tiktokName || (widget.tiktokUsername ? `@${widget.tiktokUsername}` : "TikTok")}
                              </span>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                {widget.tiktokFollowerCount != null ? (
                                  <span className="flex items-center gap-1">
                                    <Users className="h-3 w-3" /> {widget.tiktokFollowerCount.toLocaleString()} followers
                                  </span>
                                ) : (
                                  <span className="text-green-600 font-medium">Connected</span>
                                )}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center border border-border flex-shrink-0">
                              <Music2 className="h-5 w-5 text-muted-foreground opacity-50" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-muted-foreground">No source connected</span>
                              <span className="text-xs text-muted-foreground">Add a profile, hashtag, or video</span>
                            </div>
                          </>
                        )
                      ) : widget.accountConnected ? (
                        <>
                          <Avatar className="h-10 w-10 border border-border">
                            <AvatarImage src={widget.accountProfilePic || ""} />
                            <AvatarFallback><Instagram className="h-5 w-5 text-muted-foreground" /></AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col overflow-hidden">
                            <span className="text-sm font-medium text-foreground truncate">@{widget.accountUsername}</span>
                            <span className="text-xs text-green-600 font-medium">Connected</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center border border-border flex-shrink-0">
                            <Instagram className="h-5 w-5 text-muted-foreground opacity-50" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-muted-foreground">Not connected</span>
                            <span className="text-xs text-muted-foreground">Add a source to start</span>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>

                  <CardFooter className="flex gap-2 pt-0">
                    <Button variant="outline" className="flex-1" asChild>
                      <Link href={`/widgets/${widget.id}`}>
                        <Settings2 className="mr-2 h-4 w-4" /> Configure
                      </Link>
                    </Button>
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={() => handleCopyEmbed(widget.id)}
                    >
                      {copiedId === widget.id ? (
                        <><Check className="mr-2 h-4 w-4" /> Copied!</>
                      ) : copyFailedId === widget.id ? (
                        <><Code2 className="mr-2 h-4 w-4" /> Copy failed</>
                      ) : (
                        <><Code2 className="mr-2 h-4 w-4" /> Embed</>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

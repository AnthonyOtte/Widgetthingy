import { useListWidgets, useCreateWidget, useDeleteWidget } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Plus, Settings2, Trash2, Code2, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListWidgetsQueryKey } from "@workspace/api-client-react";

export function WidgetList() {
  const { data: widgets, isLoading } = useListWidgets();
  const [_, setLocation] = useLocation();
  const createWidget = useCreateWidget();
  const deleteWidget = useDeleteWidget();
  const queryClient = useQueryClient();

  const [newWidgetName, setNewWidgetName] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const handleCreate = () => {
    if (!newWidgetName.trim()) return;
    createWidget.mutate(
      { data: { name: newWidgetName } },
      {
        onSuccess: (newWidget) => {
          queryClient.invalidateQueries({ queryKey: getListWidgetsQueryKey() });
          setIsCreateOpen(false);
          setNewWidgetName("");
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

  return (
    <div className="min-h-screen bg-background p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Widgets</h1>
            <p className="text-muted-foreground mt-1 text-sm">Manage and configure your embeddable Instagram feeds.</p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" /> Create New Widget
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Widget</DialogTitle>
                <DialogDescription>Give your widget a memorable name to help identify it later.</DialogDescription>
              </DialogHeader>
              <div className="py-4">
                <Input
                  placeholder="e.g., Homepage Footer Feed"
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
              <Instagram className="h-8 w-8 text-muted-foreground" />
            </div>
            <CardTitle className="mb-2">No widgets yet</CardTitle>
            <CardDescription className="mb-6 text-center max-w-sm">
              Create your first Instagram feed widget to get started. You can configure layout, colors, and content.
            </CardDescription>
            <Button onClick={() => setIsCreateOpen(true)}>Create your first widget</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {widgets?.map((widget) => (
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
                  <CardDescription className="text-xs">
                    Created {new Date(widget.createdAt).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="flex-1 pb-4">
                  <div className="bg-muted/50 rounded-md p-3 flex items-center gap-3">
                    {widget.accountConnected ? (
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
                        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center border border-border">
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
                  <Button variant="secondary" className="flex-1">
                    <Code2 className="mr-2 h-4 w-4" /> Embed
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

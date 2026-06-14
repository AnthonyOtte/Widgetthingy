import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Save, Eye, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface EditorTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface EditorShellProps {
  widgetName: string;
  typeLabel: string;
  tabs: EditorTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onPublish: () => void;
  isPublishing: boolean;
  isDirty: boolean;
  saved: boolean;
  embedCode: string;
  children: React.ReactNode;
  preview: React.ReactNode;
}

export function EditorShell({
  widgetName,
  typeLabel,
  tabs,
  activeTab,
  onTabChange,
  onPublish,
  isPublishing,
  isDirty,
  saved,
  embedCode,
  children,
  preview,
}: EditorShellProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmbed = () => {
    navigator.clipboard.writeText(embedCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const activeLabel = tabs.find((t) => t.id === activeTab)?.label ?? "";

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden font-sans">
      {/* Sidebar */}
      <div className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col text-sidebar-foreground flex-shrink-0">
        <div className="p-3 border-b border-sidebar-border flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent flex-shrink-0">
            <Link href="/"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex flex-col overflow-hidden min-w-0">
            <span className="text-[10px] text-sidebar-foreground/50 font-semibold uppercase tracking-widest">{typeLabel}</span>
            <span className="text-sm font-semibold truncate leading-tight">{widgetName}</span>
          </div>
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          {tabs.map(({ id: tabId, label, icon: Icon }) => (
            <button
              key={tabId}
              onClick={() => onTabChange(tabId)}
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
          <h2 className="text-sm font-semibold capitalize text-foreground">{activeLabel}</h2>
          <Button
            size="sm"
            onClick={onPublish}
            disabled={isPublishing || !isDirty}
            className={`h-7 text-xs transition-all ${saved ? "bg-green-600 hover:bg-green-600" : ""}`}
          >
            {saved ? (
              <><Check className="mr-1.5 h-3.5 w-3.5" /> Saved</>
            ) : isPublishing ? (
              "Saving..."
            ) : (
              <><Save className="mr-1.5 h-3.5 w-3.5" /> Publish</>
            )}
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <div className="max-w-lg mx-auto">{children}</div>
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
          {preview}

          <div className="mt-4 p-4 rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Embed Code</span>
              <button onClick={handleCopyEmbed} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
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

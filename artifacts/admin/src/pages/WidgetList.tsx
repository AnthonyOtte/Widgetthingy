import { useListWidgets, useDeleteWidget, getListWidgetsQueryKey } from "@workspace/api-client-react";
import type { Widget } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { buildEmbedCode } from "@/lib/embed";

type WidgetKind = "instagram" | "google_reviews" | "linkedin" | "tiktok";

const TYPE_ICON: Record<WidgetKind, string> = {
  instagram: "IG",
  google_reviews: "★",
  linkedin: "IN",
  tiktok: "TT",
};

function kindOf(type: string): WidgetKind {
  if (type === "google_reviews") return "google_reviews";
  if (type === "linkedin") return "linkedin";
  if (type === "tiktok") return "tiktok";
  return "instagram";
}

function sourceLine(widget: Widget, kind: WidgetKind): { text: string; connected: boolean } {
  switch (kind) {
    case "google_reviews":
      return widget.placeConnected
        ? { text: widget.placeName ?? "Connected place", connected: true }
        : { text: "No place connected", connected: false };
    case "linkedin":
      return widget.linkedinConnected
        ? { text: widget.linkedinName ?? "Connected profile", connected: true }
        : { text: "No profile connected", connected: false };
    case "tiktok":
      return widget.tiktokConnected
        ? {
            text: widget.tiktokName || (widget.tiktokUsername ? `@${widget.tiktokUsername}` : "Connected"),
            connected: true,
          }
        : { text: "No source connected", connected: false };
    default:
      return widget.accountConnected
        ? { text: `@${widget.accountUsername}`, connected: true }
        : { text: "Not connected", connected: false };
  }
}

export function WidgetList() {
  const { data: widgets, isLoading } = useListWidgets();
  const [, setLocation] = useLocation();
  const deleteWidget = useDeleteWidget();
  const queryClient = useQueryClient();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this widget?")) return;
    deleteWidget.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWidgetsQueryKey() });
        },
      },
    );
  };

  const handleCopyEmbed = async (widgetId: string) => {
    const code = buildEmbedCode(widgetId);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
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
    <DashboardLayout active="widgets">
      <div className="dash-header">
        <div>
          <h1>Widgets</h1>
          <p>Manage all plugin types from one shared dashboard.</p>
        </div>
        <button className="primary-cta" onClick={() => setLocation("/create")}>
          ＋ Create widget
        </button>
      </div>

      {isLoading ? (
        <div className="widget-cards">
          {[0, 1, 2, 3].map((i) => (
            <div className="widget-card" key={i} style={{ opacity: 0.5 }}>
              <div className="icon">…</div>
              <h3>Loading…</h3>
              <p>Fetching your widgets.</p>
            </div>
          ))}
        </div>
      ) : !widgets || widgets.length === 0 ? (
        <div className="dash-empty">
          <h3>No widgets yet</h3>
          <p>Create your first widget to display an Instagram feed, Google reviews and more.</p>
          <button className="primary-cta" onClick={() => setLocation("/create")}>
            ＋ Create widget
          </button>
        </div>
      ) : (
        <div className="widget-cards">
          {widgets.map((widget) => {
            const kind = kindOf(widget.type ?? "");
            const src = sourceLine(widget, kind);
            return (
              <div className="widget-card" key={widget.id}>
                <div className="card-top">
                  <div className="icon">{TYPE_ICON[kind]}</div>
                  <button
                    className="del"
                    title="Delete widget"
                    onClick={() => handleDelete(widget.id)}
                  >
                    ×
                  </button>
                </div>
                <h3 title={widget.name}>{widget.name}</h3>
                <p>{src.text}</p>
                <span className={src.connected ? "status" : "status draft"}>
                  {src.connected ? "Live" : "Draft"}
                </span>
                <div className="card-actions">
                  <Link className="small-btn" href={`/widgets/${widget.id}`}>
                    Configure
                  </Link>
                  <button className="mini-btn" onClick={() => handleCopyEmbed(widget.id)}>
                    {copiedId === widget.id
                      ? "Copied!"
                      : copyFailedId === widget.id
                        ? "Copy failed"
                        : "Embed"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}

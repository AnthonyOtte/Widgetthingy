import { useLocation } from "wouter";
import { useCreateWidget, getListWidgetsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import igIcon from "@assets/icons/instagram.webp";
import googleIcon from "@assets/icons/google.webp";
import ttIcon from "@assets/icons/tiktok.webp";
import liIcon from "@assets/icons/linkedin.webp";

type WidgetKind = "instagram" | "google_reviews" | "linkedin" | "tiktok";

const TEMPLATES: { kind: WidgetKind; icon: string; title: string; copy: string; name: string }[] = [
  { kind: "instagram", icon: igIcon, title: "Instagram Feed", copy: "Grid or slider feed with account sources.", name: "Instagram Feed" },
  { kind: "google_reviews", icon: googleIcon, title: "Google Reviews", copy: "Location reviews, carousels and rating badges.", name: "Google Reviews" },
  { kind: "tiktok", icon: ttIcon, title: "TikTok Feed", copy: "Video grid or slider for campaign pages.", name: "TikTok Feed" },
  { kind: "linkedin", icon: liIcon, title: "LinkedIn Posts", copy: "Company posts, jobs and news embeds.", name: "LinkedIn Posts" },
];

export function CreateWidget() {
  const [, setLocation] = useLocation();
  const createWidget = useCreateWidget();
  const queryClient = useQueryClient();

  const create = (kind: WidgetKind, name: string) => {
    if (createWidget.isPending) return;
    createWidget.mutate(
      { data: { name, type: kind } },
      {
        onSuccess: (newWidget) => {
          queryClient.invalidateQueries({ queryKey: getListWidgetsQueryKey() });
          setLocation(`/widgets/${newWidget.id}`);
        },
      },
    );
  };

  return (
    <DashboardLayout active="create">
      <div className="dash-header">
        <div>
          <h1>Create widget</h1>
          <p>Select a plugin type. Each one uses the same dashboard design system.</p>
        </div>
        <button className="secondary-cta" onClick={() => setLocation("/dashboard")}>
          Back to dashboard
        </button>
      </div>
      <div className="create-grid">
        {TEMPLATES.map((t) => (
          <div className="create-card" key={t.kind}>
            <div className="icon"><img src={t.icon} alt={t.title} /></div>
            <h3>{t.title}</h3>
            <p>{t.copy}</p>
            <button
              className="small-btn"
              onClick={() => create(t.kind, t.name)}
              disabled={createWidget.isPending}
            >
              {createWidget.isPending ? "Creating…" : "Use template"}
            </button>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

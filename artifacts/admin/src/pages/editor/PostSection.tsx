import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PanelSection, PanelNavRow, PanelControlRow } from "@/components/ui/panel";

interface PostSectionProps {
  config: any;
  onChange: (path: string, value: any) => void;
}

const POST_STYLES = [
  { id: 1, label: "Classic", description: "Clean hover overlay with centered info" },
  { id: 2, label: "Modern", description: "Bottom slide-up bar with username and date" },
];

export function PostSection({ config, onChange }: PostSectionProps) {
  const post = config?.post ?? {};
  const [subPage, setSubPage] = useState<"main" | "popup" | "cta">("main");

  const set = (key: string, value: any) => onChange(`post.${key}`, value);
  const setEl = (key: string, value: boolean) => onChange(`post.elements.${key}`, value);
  const popup = config?.popup ?? {};
  const setPopup = (key: string, value: boolean) => onChange(`popup.elements.${key}`, value);

  if (subPage === "popup") {
    return (
      <SubPageWrapper title="Popup Settings" onBack={() => setSubPage("main")}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Choose what to show in the popup when a post is clicked.</p>
          {([
            ["user", "Account Info"],
            ["followButton", "Follow Button"],
            ["instagramLink", "Open on Instagram"],
            ["likesCount", "Likes Count"],
            ["share", "Share Button"],
            ["text", "Caption Text"],
            ["comments", "Comments"],
            ["date", "Date"],
          ] as [string, string][]).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between">
              <Label className="text-sm cursor-pointer" htmlFor={`popup-${key}`}>{label}</Label>
              <Switch
                id={`popup-${key}`}
                checked={!!(popup?.elements?.[key] !== false && popup?.elements?.[key] !== undefined ? popup?.elements?.[key] : true)}
                onCheckedChange={(v) => setPopup(key, v)}
              />
            </div>
          ))}
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "cta") {
    const cta = post?.callToAction ?? {};
    return (
      <SubPageWrapper title="Call to Action" onBack={() => setSubPage("main")}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm">Enable CTA button</Label>
            <Switch
              checked={!!cta.enabled}
              onCheckedChange={(v) => onChange("post.callToAction.enabled", v)}
            />
          </div>
          {cta.enabled && (
            <>
              <div className="space-y-1.5">
                <Label className="text-sm">Button Label</Label>
                <Input
                  value={cta.label ?? ""}
                  onChange={(e) => onChange("post.callToAction.label", e.target.value)}
                  placeholder="Shop Now"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Button URL</Label>
                <Input
                  value={cta.url ?? ""}
                  onChange={(e) => onChange("post.callToAction.url", e.target.value)}
                  placeholder="https://example.com/shop"
                />
              </div>
            </>
          )}
        </div>
      </SubPageWrapper>
    );
  }

  const currentStyle = post.style ?? 1;
  const currentStyleIdx = POST_STYLES.findIndex((s) => s.id === currentStyle);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-foreground mb-2 px-0.5">Post Style</p>
        <div className="relative border border-border rounded-lg overflow-hidden bg-card">
          <div className="aspect-video bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary mb-1">Style {currentStyle}</div>
              <div className="text-sm text-muted-foreground">{POST_STYLES[currentStyleIdx]?.description}</div>
            </div>
          </div>
          <div className="flex items-center justify-between p-3">
            <button
              onClick={() => {
                const prev = currentStyleIdx === 0 ? POST_STYLES.length - 1 : currentStyleIdx - 1;
                set("style", POST_STYLES[prev].id);
              }}
              className="p-1.5 rounded-md hover:bg-muted transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex gap-1.5">
              {POST_STYLES.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => set("style", s.id)}
                  className={`h-2 w-2 rounded-full transition-all ${i === currentStyleIdx ? "bg-primary w-4" : "bg-border"}`}
                />
              ))}
            </div>
            <button
              onClick={() => {
                const next = (currentStyleIdx + 1) % POST_STYLES.length;
                set("style", POST_STYLES[next].id);
              }}
              className="p-1.5 rounded-md hover:bg-muted transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <PanelSection title="Appearance">
        <PanelControlRow label="Aspect Ratio">
          <Select value={post.aspectRatio ?? "1:1"} onValueChange={(v) => set("aspectRatio", v)}>
            <SelectTrigger className="w-[140px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1:1">1:1 Classic</SelectItem>
              <SelectItem value="4:5">4:5 Portrait</SelectItem>
            </SelectContent>
          </Select>
        </PanelControlRow>
      </PanelSection>

      <PanelSection title="Post Elements">
        {([
          ["user", "Account Info"],
          ["date", "Date"],
          ["instagramLink", "Instagram Link"],
          ["likesCount", "Likes Count"],
          ["commentsCount", "Comments Count"],
          ["share", "Share Button"],
          ["text", "Caption Text"],
        ] as [string, string][]).map(([key, label]) => (
          <PanelControlRow key={key} label={label} inputId={`el-${key}`}>
            <Switch
              id={`el-${key}`}
              checked={!!(post?.elements?.[key] !== false)}
              onCheckedChange={(v) => setEl(key, v)}
            />
          </PanelControlRow>
        ))}
        <PanelControlRow label="Follow Button" inputId="el-follow">
          <Switch
            id="el-follow"
            checked={config?.header?.showFollowButton !== false}
            onCheckedChange={(v) => onChange("header.showFollowButton", v)}
          />
        </PanelControlRow>
      </PanelSection>

      <PanelSection title="Interaction">
        <PanelControlRow label="On Post Click">
          <Select value={post.clickAction ?? "popup"} onValueChange={(v) => set("clickAction", v)}>
            <SelectTrigger className="w-[160px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popup">Open Popup</SelectItem>
              <SelectItem value="instagram">Open on Instagram</SelectItem>
              <SelectItem value="none">Do Nothing</SelectItem>
            </SelectContent>
          </Select>
        </PanelControlRow>
        {post.clickAction === "popup" && (
          <PanelNavRow
            label="Popup Settings"
            value="Manage popup elements"
            onClick={() => setSubPage("popup")}
          />
        )}
        <PanelNavRow
          label="Call to Action"
          value={post.callToAction?.enabled ? `"${post.callToAction?.label}"` : "Disabled"}
          onClick={() => setSubPage("cta")}
        />
      </PanelSection>
    </div>
  );
}

function SubPageWrapper({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-primary hover:underline font-medium">
        ← Back to Post
      </button>
      <h3 className="text-base font-semibold">{title}</h3>
      {children}
    </div>
  );
}

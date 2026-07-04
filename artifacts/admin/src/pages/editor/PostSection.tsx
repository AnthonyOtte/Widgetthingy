import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
      {/* Post Style Carousel */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Post Style</h3>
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

      {/* Aspect Ratio */}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Aspect Ratio</Label>
        <Select value={post.aspectRatio ?? "1:1"} onValueChange={(v) => set("aspectRatio", v)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1:1">1:1 Classic</SelectItem>
            <SelectItem value="4:5">4:5 Portrait</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Post Elements */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Post Elements</h3>
        <div className="space-y-3">
          {([
            ["user", "Account Info"],
            ["date", "Date"],
            ["instagramLink", "Instagram Link"],
            ["likesCount", "Likes Count"],
            ["commentsCount", "Comments Count"],
            ["share", "Share Button"],
            ["text", "Caption Text"],
          ] as [string, string][]).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between">
              <Label className="text-sm cursor-pointer" htmlFor={`el-${key}`}>{label}</Label>
              <Switch
                id={`el-${key}`}
                checked={!!(post?.elements?.[key] !== false)}
                onCheckedChange={(v) => setEl(key, v)}
              />
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Follow Button (header) */}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Follow Button</Label>
        <Switch
          checked={config?.header?.showFollowButton !== false}
          onCheckedChange={(v) => onChange("header.showFollowButton", v)}
        />
      </div>

      <Separator />

      {/* Click Action */}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">On Post Click</Label>
        <Select value={post.clickAction ?? "popup"} onValueChange={(v) => set("clickAction", v)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="popup">Open Popup</SelectItem>
            <SelectItem value="instagram">Open on Instagram</SelectItem>
            <SelectItem value="none">Do Nothing</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Sub-pages */}
      <div className="space-y-2">
        {post.clickAction === "popup" && (
          <SubPageLink label="Popup Settings" description="Manage popup elements" onClick={() => setSubPage("popup")} />
        )}
        <SubPageLink label="Call to Action" description={post.callToAction?.enabled ? `"${post.callToAction?.label}"` : "Disabled"} onClick={() => setSubPage("cta")} />
      </div>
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

function SubPageLink({ label, description, onClick }: { label: string; description: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:border-primary/50 hover:bg-primary/5 transition-all text-left"
    >
      <span className="text-sm font-medium">{label}</span>
      <span className="text-xs text-muted-foreground flex items-center gap-1">{description} <span className="text-base leading-none">›</span></span>
    </button>
  );
}

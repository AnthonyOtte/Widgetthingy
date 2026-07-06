import { useRef } from "react";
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
  {
    id: 1,
    label: "Classic",
    description: "Centred hover overlay with likes & date",
    preview: (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg relative overflow-hidden">
        <div className="grid grid-cols-3 gap-0.5 w-full h-full p-1">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-slate-300 rounded-sm relative overflow-hidden">
              <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="text-white text-xs">♥ 123</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 2,
    label: "Modern",
    description: "Bottom slide-up bar with username & date",
    preview: (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-50 to-purple-100 rounded-lg p-1">
        <div className="grid grid-cols-3 gap-0.5 w-full h-full">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-purple-200 rounded-sm relative overflow-hidden">
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1 py-0.5">
                <div className="w-8 h-1 bg-white/70 rounded mb-0.5" />
                <div className="w-5 h-0.5 bg-white/40 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 3,
    label: "Minimal",
    description: "Clean grid, no overlay — focus on images",
    preview: (
      <div className="w-full h-full flex items-center justify-center bg-white rounded-lg p-1">
        <div className="grid grid-cols-3 gap-0.5 w-full h-full">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-sm" />
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 4,
    label: "Card",
    description: "Rounded card with shadow and caption below",
    preview: (
      <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg p-1.5 gap-1.5">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex-1 bg-white rounded-xl shadow flex flex-col overflow-hidden">
            <div className="flex-1 bg-blue-100" />
            <div className="px-1.5 py-1">
              <div className="w-full h-1 bg-gray-200 rounded mb-0.5" />
              <div className="w-3/4 h-0.5 bg-gray-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 5,
    label: "Compact",
    description: "Tighter grid, 4-column layout with no gap",
    preview: (
      <div className="w-full h-full flex items-center justify-center bg-white rounded-lg p-1">
        <div className="grid grid-cols-4 gap-px w-full h-full">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-rose-100" />
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 6,
    label: "Masonry",
    description: "Varied-height columns for a natural flow",
    preview: (
      <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg p-1.5 gap-1">
        {[0, 1, 2].map((col) => (
          <div key={col} className="flex-1 flex flex-col gap-1">
            {[0, 1].map((row) => (
              <div
                key={row}
                className="w-full rounded-sm bg-emerald-100"
                style={{ height: col === 1 ? (row === 0 ? "60%" : "40%") : (row === 0 ? "40%" : "60%") }}
              />
            ))}
          </div>
        ))}
      </div>
    ),
  },
];

export function PostSection({ config, onChange }: PostSectionProps) {
  const post = config?.post ?? {};
  const [subPage, setSubPage] = useState<"main" | "popup" | "cta">("main");
  const scrollRef = useRef<HTMLDivElement>(null);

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
  const currentIdx = POST_STYLES.findIndex((s) => s.id === currentStyle);

  const scrollLeft = () => {
    const el = scrollRef.current;
    if (!el) return;
    const itemW = el.firstElementChild?.getBoundingClientRect().width ?? 120;
    el.scrollBy({ left: -itemW - 8, behavior: "smooth" });
  };
  const scrollRight = () => {
    const el = scrollRef.current;
    if (!el) return;
    const itemW = el.firstElementChild?.getBoundingClientRect().width ?? 120;
    el.scrollBy({ left: itemW + 8, behavior: "smooth" });
  };

  return (
    <div className="space-y-5">
      {/* Post Style strip */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-foreground mb-2 px-0.5">Post Style</p>
        <div className="relative">
          <button
            onClick={scrollLeft}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white border border-border shadow flex items-center justify-center hover:bg-muted transition-colors"
            style={{ marginLeft: "-10px" }}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-scroll scroll-smooth"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {POST_STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => set("style", s.id)}
                className={`flex-none w-[140px] rounded-xl border-2 overflow-hidden transition-all ${
                  currentStyle === s.id
                    ? "border-primary shadow-md shadow-primary/20"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <div className="h-[90px] bg-muted/30">{s.preview}</div>
                <div className={`px-2 py-2 text-left ${currentStyle === s.id ? "bg-primary/5" : "bg-card"}`}>
                  <div className={`text-xs font-bold ${currentStyle === s.id ? "text-primary" : "text-foreground"}`}>
                    {s.label}
                  </div>
                  <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">{s.description}</div>
                </div>
              </button>
            ))}
          </div>

          <button
            onClick={scrollRight}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white border border-border shadow flex items-center justify-center hover:bg-muted transition-colors"
            style={{ marginRight: "-10px" }}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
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
              <SelectItem value="16:9">16:9 Wide</SelectItem>
              <SelectItem value="3:4">3:4 Portrait</SelectItem>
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

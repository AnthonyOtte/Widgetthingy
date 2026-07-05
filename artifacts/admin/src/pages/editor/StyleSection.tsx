import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, AlertCircle } from "lucide-react";

interface StyleSectionProps {
  config: any;
  onChange: (path: string, value: any) => void;
}

const COLOR_SCHEMES = [
  "Default", "Sky", "Dark", "Emerald", "Jeans",
  "Leather", "Light", "Night Life", "Orange", "Red Power", "Yellow", "Custom"
];

const PALETTE = [
  "#000000", "#1a1a1a", "#333333", "#4d4d4d", "#666666", "#808080", "#999999", "#b3b3b3",
  "#ffffff", "#f5f5f5", "#ffe4e1", "#ffd700", "#ff8c00", "#ff4500", "#dc143c", "#ff1493",
  "#9400d3", "#4b0082", "#0000ff", "#0000cd", "#006400", "#228b22", "#2e8b57", "#20b2aa",
  "#00ced1", "#4682b4", "#1e90ff", "#00bfff", "#87ceeb", "#7fffd4", "#adff2f", "#ffff00",
  "#ffa500", "#ff6347", "#ff69b4", "#da70d6", "#ee82ee", "#dda0dd", "#d8bfd8", "#c71585",
];

function validateCss(css: string): { ok: boolean; message: string } {
  const text = css.trim();
  if (!text) return { ok: true, message: "No custom CSS to validate." };
  let depth = 0;
  for (const ch of text) {
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth < 0) return { ok: false, message: "Unbalanced braces: unexpected '}'." };
    }
  }
  if (depth !== 0) return { ok: false, message: "Unbalanced braces: missing '}'." };
  if (!text.includes("{")) return { ok: false, message: "No CSS rules found." };
  return { ok: true, message: "CSS looks valid." };
}

function normalizeHex(raw: string): string | null {
  const s = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(s)) return "#" + s.toLowerCase();
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    const [a, b, c] = s;
    return "#" + (a + a + b + b + c + c).toLowerCase();
  }
  return null;
}

function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value || "#000000");

  useEffect(() => {
    setDraft(value || "#000000");
  }, [value]);

  function handleHexInput(raw: string) {
    setDraft(raw);
    const normalized = normalizeHex(raw);
    if (normalized) onChange(normalized);
  }

  function handleBlur() {
    const normalized = normalizeHex(draft);
    if (!normalized) setDraft(value || "#000000");
  }

  return (
    <div>
      <div className="grid grid-cols-8 gap-1.5 mb-2">
        {PALETTE.map((color) => (
          <button
            key={color}
            onClick={() => onChange(color)}
            className={`w-7 h-7 rounded-md border-2 transition-transform hover:scale-110 ${
              value === color ? "border-primary scale-110" : "border-transparent"
            }`}
            style={{ backgroundColor: color }}
            title={color}
          />
        ))}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <input
          type="color"
          value={normalizeHex(draft) ?? (value || "#000000")}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer border border-border"
        />
        <input
          type="text"
          value={draft}
          onChange={(e) => handleHexInput(e.target.value)}
          onBlur={handleBlur}
          placeholder="#000000"
          spellCheck={false}
          className="w-24 h-8 rounded-md border border-border bg-background px-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>
    </div>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-sm">{label}</Label>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-2 py-1 rounded-md border border-border hover:border-primary/50 transition-colors"
        >
          <span className="w-5 h-5 rounded-sm border border-border/50" style={{ backgroundColor: value || "#fff" }} />
          <span className="text-xs font-mono text-muted-foreground">{value || "#000000"}</span>
        </button>
      </div>
      {open && (
        <div className="mt-2 p-3 rounded-lg border border-border bg-muted/30">
          <ColorPicker value={value || "#000000"} onChange={(v) => { onChange(v); }} />
        </div>
      )}
    </div>
  );
}

export function StyleSection({ config, onChange }: StyleSectionProps) {
  const style = config?.style ?? {};
  const [subPage, setSubPage] = useState<"main" | "profileInfo" | "postStyle" | "loadMore" | "popup" | "css">("main");
  const [cssValidation, setCssValidation] = useState<{ ok: boolean; message: string } | null>(null);

  const set = (path: string, value: any) => onChange(`style.${path}`, value);

  if (subPage === "profileInfo") {
    const header = config?.header ?? {};
    const headerOn = header.show !== false;
    const rows: { key: string; label: string }[] = [
      { key: "showAvatar", label: "Profile Picture" },
      { key: "showName", label: "Name" },
      { key: "showUsername", label: "Username" },
      { key: "showPostCount", label: "Posts Count" },
      { key: "showFollowerCount", label: "Followers Count" },
      { key: "showFollowingCount", label: "Following Count" },
    ];
    return (
      <SubPageWrapper title="Profile Info" onBack={() => setSubPage("main")}>
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">Choose what to show in the header above your posts.</p>
          <div className="flex items-center justify-between">
            <Label className="text-sm">Show Header</Label>
            <Switch checked={headerOn} onCheckedChange={(v) => onChange("header.show", v)} />
          </div>
          {headerOn && rows.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between">
              <Label className="text-sm">{label}</Label>
              <Switch checked={header[key] !== false} onCheckedChange={(v) => onChange(`header.${key}`, v)} />
            </div>
          ))}
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "postStyle") {
    const ps = style.postStyle ?? {};
    return (
      <SubPageWrapper title="Post Style" onBack={() => setSubPage("main")}>
        <div className="space-y-4">
          <ColorRow label="Background Color" value={ps.bgColor} onChange={(v) => set("postStyle.bgColor", v)} />
          <ColorRow label="Text Color" value={ps.textColor} onChange={(v) => set("postStyle.textColor", v)} />
          <ColorRow label="Links Color" value={ps.linksColor} onChange={(v) => set("postStyle.linksColor", v)} />
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "loadMore") {
    const lb = style.loadMoreButton ?? {};
    return (
      <SubPageWrapper title="Load More Button" onBack={() => setSubPage("main")}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm">Show Load More Button</Label>
            <Switch checked={lb.enabled !== false} onCheckedChange={(v) => set("loadMoreButton.enabled", v)} />
          </div>
          {lb.enabled !== false && (
            <>
              <ColorRow label="Background Color" value={lb.bgColor} onChange={(v) => set("loadMoreButton.bgColor", v)} />
              <ColorRow label="Text Color" value={lb.textColor} onChange={(v) => set("loadMoreButton.textColor", v)} />
            </>
          )}
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "popup") {
    const pop = style.popup ?? {};
    return (
      <SubPageWrapper title="Popup Colors" onBack={() => setSubPage("main")}>
        <div className="space-y-4">
          <ColorRow label="Background Color" value={pop.bgColor} onChange={(v) => set("popup.bgColor", v)} />
          <ColorRow label="Text Color" value={pop.textColor} onChange={(v) => set("popup.textColor", v)} />
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "css") {
    return (
      <SubPageWrapper title="Custom CSS" onBack={() => setSubPage("main")}>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Add custom CSS to fine-tune the widget appearance. Use <code className="bg-muted px-1 rounded">.instawidget</code> as the root selector.
          </p>
          <Textarea
            className="font-mono text-sm min-h-[200px]"
            placeholder=".instawidget { ... }"
            value={style.customCss ?? ""}
            onChange={(e) => { set("customCss", e.target.value); setCssValidation(null); }}
          />
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCssValidation(validateCss(style.customCss ?? ""))}
            >
              Validate
            </Button>
            {cssValidation && (
              <span className={`flex items-center gap-1 text-xs ${cssValidation.ok ? "text-green-600" : "text-destructive"}`}>
                {cssValidation.ok ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                {cssValidation.message}
              </span>
            )}
          </div>
        </div>
      </SubPageWrapper>
    );
  }

  return (
    <div className="space-y-5">
      {/* Color Scheme */}
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Color Scheme</h3>
        <Select value={style.colorScheme ?? "Default"} onValueChange={(v) => set("colorScheme", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COLOR_SCHEMES.map((scheme) => (
              <SelectItem key={scheme} value={scheme}>{scheme}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Display */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Display</h3>
        <SubPageLink
          label="Profile Info"
          description={config?.header?.show === false ? "Header hidden" : "Name, username, stats"}
          onClick={() => setSubPage("profileInfo")}
        />
      </div>

      <Separator />

      {/* Sub-pages */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Fine-tune Colors</h3>
        <SubPageLink label="Post Style" description="Background, text, links" onClick={() => setSubPage("postStyle")} />
        <SubPageLink label="Load More Button" description={style.loadMoreButton?.enabled === false ? "Hidden" : "Button background and text"} onClick={() => setSubPage("loadMore")} />
        <SubPageLink label="Popup" description="Popup background and text" onClick={() => setSubPage("popup")} />
        <SubPageLink label="Custom CSS" description={style.customCss ? "Custom styles applied" : "None"} onClick={() => setSubPage("css")} />
      </div>
    </div>
  );
}

function SubPageWrapper({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-primary hover:underline font-medium">
        ← Back to Style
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

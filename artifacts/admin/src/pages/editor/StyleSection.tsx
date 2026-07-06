import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, AlertCircle, ChevronDown } from "lucide-react";
import { PanelSection, PanelNavRow, PanelControlRow } from "@/components/ui/panel";

interface StyleSectionProps {
  config: any;
  onChange: (path: string, value: any) => void;
}

const COLOR_SCHEMES = [
  "Default", "Sky", "Dark", "Emerald", "Jeans",
  "Leather", "Light", "Night Life", "Orange", "Red Power", "Yellow", "Custom"
];

const PALETTE = [
  "#000000", "#1a1a1a", "#333333", "#555555", "#808080", "#b3b3b3", "#e0e0e0", "#ffffff",
  "#ffd6d6", "#ff6b6b", "#dc143c", "#8b0000", "#ff8c00", "#ffd700", "#adff2f", "#00c853",
  "#b9f6ca", "#00bcd4", "#0288d1", "#1565c0", "#311b92", "#7b1fa2", "#c2185b", "#ff69b4",
  "#e8eaf6", "#c5cae9", "#9fa8da", "#7986cb", "#3949ab", "#1a237e", "#fce4ec", "#f8bbd0",
  "#e1f5fe", "#b3e5fc", "#81d4fa", "#29b6f6", "#e8f5e9", "#c8e6c9", "#a5d6a7", "#66bb6a",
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

  const displayColor = normalizeHex(draft) ?? value ?? "#000000";

  return (
    <div className="space-y-3">
      <div
        className="w-full h-7 rounded-lg border border-border/50 shadow-inner"
        style={{ background: displayColor }}
      />
      <div className="grid grid-cols-8 gap-1">
        {PALETTE.map((color) => (
          <button
            key={color}
            onClick={() => { onChange(color); setDraft(color); }}
            className="w-6 h-6 rounded-md transition-all hover:scale-110 focus:outline-none"
            style={{
              backgroundColor: color,
              boxShadow: value === color
                ? `0 0 0 2px white, 0 0 0 3.5px ${color}`
                : color === "#ffffff" ? "inset 0 0 0 1px rgba(0,0,0,0.15)" : "none",
            }}
            title={color}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <label className="relative flex-shrink-0 cursor-pointer">
          <div
            className="w-8 h-8 rounded-lg border-2 border-border shadow-sm overflow-hidden"
            style={{ backgroundColor: displayColor }}
          />
          <input
            type="color"
            value={displayColor}
            onChange={(e) => { onChange(e.target.value); setDraft(e.target.value); }}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </label>
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono select-none">#</span>
          <input
            type="text"
            value={draft.replace(/^#/, "")}
            onChange={(e) => handleHexInput("#" + e.target.value)}
            onBlur={handleBlur}
            placeholder="000000"
            spellCheck={false}
            maxLength={7}
            className="w-full h-8 rounded-lg border border-border bg-background pl-6 pr-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>
    </div>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const safeValue = value || "#000000";
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-muted/30 transition-all"
      >
        <span className="text-sm font-medium">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">{safeValue}</span>
          <div
            className="w-5 h-5 rounded-md border border-border/60 shadow-sm flex-shrink-0"
            style={{ backgroundColor: safeValue }}
          />
          <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
      </button>
      {open && (
        <div className="mt-1.5 p-3 rounded-xl border border-border bg-card/50 shadow-sm">
          <ColorPicker value={safeValue} onChange={(v) => { onChange(v); }} />
        </div>
      )}
    </div>
  );
}

function CustomColorSection({ config, onChange }: StyleSectionProps) {
  const style = config?.style ?? {};
  const set = (path: string, value: any) => onChange(`style.${path}`, value);
  const ps = style.postStyle ?? {};
  const lb = style.loadMoreButton ?? {};
  const pop = style.popup ?? {};
  const [openGroup, setOpenGroup] = useState<"post" | "loadMore" | "popup" | null>("post");

  return (
    <div className="space-y-2">
      {/* Post Style Colors */}
      <div className="rounded-xl border border-border overflow-hidden">
        <button
          onClick={() => setOpenGroup(openGroup === "post" ? null : "post")}
          className="w-full flex items-center justify-between px-3.5 py-2.5 bg-card hover:bg-muted/30 transition-colors"
        >
          <span className="text-sm font-semibold">Post Style</span>
          <div className="flex items-center gap-1.5">
            {[ps.bgColor, ps.textColor, ps.linksColor].filter(Boolean).map((c, i) => (
              <div key={i} className="w-4 h-4 rounded border border-border/60" style={{ backgroundColor: c }} />
            ))}
            <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground ml-1 transition-transform ${openGroup === "post" ? "rotate-180" : ""}`} />
          </div>
        </button>
        {openGroup === "post" && (
          <div className="px-3 pb-3 pt-2 space-y-2 bg-muted/10 border-t border-border">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Background", key: "bgColor", val: ps.bgColor },
                { label: "Text", key: "textColor", val: ps.textColor },
                { label: "Links", key: "linksColor", val: ps.linksColor },
              ].map(({ label, key, val }) => (
                <div key={key} className="space-y-1">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
                  <label className="relative block cursor-pointer group">
                    <div
                      className="w-full h-9 rounded-lg border-2 border-border group-hover:border-primary/50 transition-colors shadow-sm"
                      style={{ backgroundColor: val || "#ffffff" }}
                    />
                    <input
                      type="color"
                      value={normalizeHex(val ?? "") ?? "#ffffff"}
                      onChange={(e) => set(`postStyle.${key}`, e.target.value)}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    />
                    <div className="mt-1 text-center text-[10px] font-mono text-muted-foreground">
                      {(val || "#ffffff").toUpperCase()}
                    </div>
                  </label>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Fine-tune</p>
              <ColorRow label="Background Color" value={ps.bgColor} onChange={(v) => set("postStyle.bgColor", v)} />
              <ColorRow label="Text Color" value={ps.textColor} onChange={(v) => set("postStyle.textColor", v)} />
              <ColorRow label="Links Color" value={ps.linksColor} onChange={(v) => set("postStyle.linksColor", v)} />
            </div>
          </div>
        )}
      </div>

      {/* Load More Button Colors */}
      {style.loadMoreButton?.enabled !== false && (
        <div className="rounded-xl border border-border overflow-hidden">
          <button
            onClick={() => setOpenGroup(openGroup === "loadMore" ? null : "loadMore")}
            className="w-full flex items-center justify-between px-3.5 py-2.5 bg-card hover:bg-muted/30 transition-colors"
          >
            <span className="text-sm font-semibold">Load More Button</span>
            <div className="flex items-center gap-1.5">
              {[lb.bgColor, lb.textColor].filter(Boolean).map((c, i) => (
                <div key={i} className="w-4 h-4 rounded border border-border/60" style={{ backgroundColor: c }} />
              ))}
              <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground ml-1 transition-transform ${openGroup === "loadMore" ? "rotate-180" : ""}`} />
            </div>
          </button>
          {openGroup === "loadMore" && (
            <div className="px-3 pb-3 pt-2 space-y-2 bg-muted/10 border-t border-border">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Background", key: "bgColor", val: lb.bgColor },
                  { label: "Text", key: "textColor", val: lb.textColor },
                ].map(({ label, key, val }) => (
                  <div key={key} className="space-y-1">
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
                    <label className="relative block cursor-pointer group">
                      <div
                        className="w-full h-9 rounded-lg border-2 border-border group-hover:border-primary/50 transition-colors shadow-sm"
                        style={{ backgroundColor: val || "#ffffff" }}
                      />
                      <input
                        type="color"
                        value={normalizeHex(val ?? "") ?? "#ffffff"}
                        onChange={(e) => set(`loadMoreButton.${key}`, e.target.value)}
                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                      />
                      <div className="mt-1 text-center text-[10px] font-mono text-muted-foreground">
                        {(val || "#ffffff").toUpperCase()}
                      </div>
                    </label>
                  </div>
                ))}
              </div>
              <ColorRow label="Background Color" value={lb.bgColor} onChange={(v) => set("loadMoreButton.bgColor", v)} />
              <ColorRow label="Text Color" value={lb.textColor} onChange={(v) => set("loadMoreButton.textColor", v)} />
            </div>
          )}
        </div>
      )}

      {/* Popup Colors */}
      <div className="rounded-xl border border-border overflow-hidden">
        <button
          onClick={() => setOpenGroup(openGroup === "popup" ? null : "popup")}
          className="w-full flex items-center justify-between px-3.5 py-2.5 bg-card hover:bg-muted/30 transition-colors"
        >
          <span className="text-sm font-semibold">Popup</span>
          <div className="flex items-center gap-1.5">
            {[pop.bgColor, pop.textColor].filter(Boolean).map((c, i) => (
              <div key={i} className="w-4 h-4 rounded border border-border/60" style={{ backgroundColor: c }} />
            ))}
            <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground ml-1 transition-transform ${openGroup === "popup" ? "rotate-180" : ""}`} />
          </div>
        </button>
        {openGroup === "popup" && (
          <div className="px-3 pb-3 pt-2 space-y-2 bg-muted/10 border-t border-border">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Background", key: "bgColor", val: pop.bgColor },
                { label: "Text", key: "textColor", val: pop.textColor },
              ].map(({ label, key, val }) => (
                <div key={key} className="space-y-1">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
                  <label className="relative block cursor-pointer group">
                    <div
                      className="w-full h-9 rounded-lg border-2 border-border group-hover:border-primary/50 transition-colors shadow-sm"
                      style={{ backgroundColor: val || "#ffffff" }}
                    />
                    <input
                      type="color"
                      value={normalizeHex(val ?? "") ?? "#ffffff"}
                      onChange={(e) => set(`popup.${key}`, e.target.value)}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    />
                    <div className="mt-1 text-center text-[10px] font-mono text-muted-foreground">
                      {(val || "#ffffff").toUpperCase()}
                    </div>
                  </label>
                </div>
              ))}
            </div>
            <ColorRow label="Background Color" value={pop.bgColor} onChange={(v) => set("popup.bgColor", v)} />
            <ColorRow label="Text Color" value={pop.textColor} onChange={(v) => set("popup.textColor", v)} />
          </div>
        )}
      </div>
    </div>
  );
}

export function StyleSection({ config, onChange }: StyleSectionProps) {
  const style = config?.style ?? {};
  const [subPage, setSubPage] = useState<"main" | "profileInfo" | "css">("main");
  const [cssValidation, setCssValidation] = useState<{ ok: boolean; message: string } | null>(null);

  const set = (path: string, value: any) => onChange(`style.${path}`, value);
  const isCustom = (style.colorScheme ?? "Default") === "Custom";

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

  const loadMoreEnabled = style.loadMoreButton?.enabled !== false;

  return (
    <div className="space-y-5">
      <PanelSection title="Color Scheme">
        <div className="px-4 py-3 space-y-3">
          <Select value={style.colorScheme ?? "Default"} onValueChange={(v) => set("colorScheme", v)}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COLOR_SCHEMES.map((scheme) => (
                <SelectItem key={scheme} value={scheme}>{scheme}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Inline custom colour editors — visible only when Custom is selected */}
          {isCustom && (
            <div className="pt-1 space-y-2">
              <div className="flex items-center gap-2 pb-1">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Custom colours</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <CustomColorSection config={config} onChange={onChange} />
            </div>
          )}
        </div>
      </PanelSection>

      <PanelSection title="Display">
        <PanelNavRow
          label="Profile Info"
          value={config?.header?.show === false ? "Header hidden" : "Name, username, stats"}
          onClick={() => setSubPage("profileInfo")}
        />
        <PanelControlRow label="Follow Button">
          <Switch
            checked={config?.header?.showFollowButton !== false}
            onCheckedChange={(v) => onChange("header.showFollowButton", v)}
          />
        </PanelControlRow>
        <PanelControlRow label="Load More Button">
          <Switch
            checked={loadMoreEnabled}
            onCheckedChange={(v) => set("loadMoreButton.enabled", v)}
          />
        </PanelControlRow>
        <PanelControlRow label="Read More in Captions">
          <Switch
            checked={style.showReadMore !== false}
            onCheckedChange={(v) => set("showReadMore", v)}
          />
        </PanelControlRow>
      </PanelSection>

      {/* Fine-tune colors for non-custom schemes too */}
      {!isCustom && (
        <PanelSection title="Fine-tune Colors">
          <PanelNavRow label="Post Style" value="Background, text, links" onClick={() => {
            set("colorScheme", "Custom");
          }} />
          {loadMoreEnabled && (
            <PanelNavRow
              label="Load More Button"
              value="Button background and text"
              onClick={() => set("colorScheme", "Custom")}
            />
          )}
          <PanelNavRow label="Popup" value="Popup background and text" onClick={() => set("colorScheme", "Custom")} />
        </PanelSection>
      )}

      <PanelSection title="Advanced">
        <PanelNavRow
          label="Custom CSS"
          value={style.customCss ? "Custom styles applied" : "None"}
          onClick={() => setSubPage("css")}
        />
      </PanelSection>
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

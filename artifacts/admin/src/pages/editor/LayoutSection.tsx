import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus, LayoutGrid, SlidersHorizontal } from "lucide-react";

interface LayoutSectionProps {
  config: any;
  onChange: (path: string, value: any) => void;
}

export function LayoutSection({ config, onChange }: LayoutSectionProps) {
  const layout = config?.layout ?? {};
  const [subPage, setSubPage] = useState<"main" | "columns" | "slider" | "title">("main");

  const set = (key: string, value: any) => onChange(`layout.${key}`, value);
  const setSlider = (key: string, value: any) => onChange(`layout.sliderSettings.${key}`, value);

  if (subPage === "columns") {
    return (
      <SubPageWrapper title="Columns & Rows" onBack={() => setSubPage("main")}>
        <div className="space-y-5">
          <FieldRow label="Columns Mode">
            <ToggleButtons
              options={[{ value: "auto", label: "Auto" }, { value: "manual", label: "Manual" }]}
              value={layout.columnsMode ?? "auto"}
              onChange={(v) => set("columnsMode", v)}
            />
          </FieldRow>
          {layout.columnsMode === "manual" && (
            <FieldRow label="Columns">
              <NumberInput value={layout.columns ?? 3} onChange={(v) => set("columns", v)} min={1} max={12} />
            </FieldRow>
          )}
          <FieldRow label="Rows">
            <NumberInput value={layout.rows ?? 2} onChange={(v) => set("rows", v)} min={1} max={20} />
          </FieldRow>
          <FieldRow label="Gap">
            <Input value={layout.gap ?? "4px"} onChange={(e) => set("gap", e.target.value)} className="max-w-[120px]" />
          </FieldRow>
          <FieldRow label="Width">
            <Input value={layout.width ?? "100%"} onChange={(e) => set("width", e.target.value)} className="max-w-[120px]" />
          </FieldRow>
          <Separator />
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-semibold uppercase tracking-wider">Mobile Breakpoints</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const bps = [...(layout.mobileBreakpoints ?? [])];
                  bps.push({ breakpoint: 768, columns: 2, rows: 4 });
                  set("mobileBreakpoints", bps);
                }}
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add
              </Button>
            </div>
            {(layout.mobileBreakpoints ?? []).map((bp: any, i: number) => (
              <div key={i} className="flex items-center gap-2 mb-2">
                <Input
                  placeholder="px"
                  value={bp.breakpoint}
                  onChange={(e) => {
                    const bps = [...layout.mobileBreakpoints];
                    bps[i] = { ...bps[i], breakpoint: Number(e.target.value) };
                    set("mobileBreakpoints", bps);
                  }}
                  className="w-20"
                />
                <Input
                  placeholder="cols"
                  value={bp.columns}
                  onChange={(e) => {
                    const bps = [...layout.mobileBreakpoints];
                    bps[i] = { ...bps[i], columns: Number(e.target.value) };
                    set("mobileBreakpoints", bps);
                  }}
                  className="w-16"
                />
                <Input
                  placeholder="rows"
                  value={bp.rows}
                  onChange={(e) => {
                    const bps = [...layout.mobileBreakpoints];
                    bps[i] = { ...bps[i], rows: Number(e.target.value) };
                    set("mobileBreakpoints", bps);
                  }}
                  className="w-16"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    const bps = layout.mobileBreakpoints.filter((_: any, idx: number) => idx !== i);
                    set("mobileBreakpoints", bps);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "slider") {
    const ss = layout.sliderSettings ?? {};
    return (
      <SubPageWrapper title="Slider Settings" onBack={() => setSubPage("main")}>
        <div className="space-y-5">
          <FieldRow label="Autoplay">
            <Switch checked={!!ss.autoplay} onCheckedChange={(v) => setSlider("autoplay", v)} />
          </FieldRow>
          {ss.autoplay && (
            <FieldRow label="Interval (ms)">
              <NumberInput value={ss.autoplayInterval ?? 3000} onChange={(v) => setSlider("autoplayInterval", v)} min={500} step={500} />
            </FieldRow>
          )}
          <FieldRow label="Loop">
            <Switch checked={ss.loop !== false} onCheckedChange={(v) => setSlider("loop", v)} />
          </FieldRow>
          <FieldRow label="Show Arrows">
            <Switch checked={ss.arrows !== false} onCheckedChange={(v) => setSlider("arrows", v)} />
          </FieldRow>
          {ss.arrows !== false && (
            <>
              <FieldRow label="Arrow Style">
                <SelectRow
                  value={ss.arrowStyle ?? "solid"}
                  onChange={(v) => setSlider("arrowStyle", v)}
                  options={[["solid", "Solid"], ["glass", "Glass"], ["minimal", "Minimal"]]}
                />
              </FieldRow>
              <FieldRow label="Arrow Type">
                <SelectRow
                  value={ss.arrowShape ?? "chevron"}
                  onChange={(v) => setSlider("arrowShape", v)}
                  options={[["chevron", "Chevron"], ["arrow", "Arrow"], ["triangle", "Triangle"]]}
                />
              </FieldRow>
              <FieldRow label="Position">
                <SelectRow
                  value={ss.arrowPosition ?? "inside"}
                  onChange={(v) => setSlider("arrowPosition", v)}
                  options={[["inside", "Inside"], ["edge", "Edge"], ["outside", "Outside"]]}
                />
              </FieldRow>
              <FieldRow label="Opacity (%)">
                <NumberInput value={ss.arrowOpacity ?? 100} onChange={(v) => setSlider("arrowOpacity", v)} min={0} max={100} step={5} />
              </FieldRow>
            </>
          )}
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "title") {
    return (
      <SubPageWrapper title="Feed Title" onBack={() => setSubPage("main")}>
        <div className="space-y-2">
          <Label>Title text (leave blank to hide)</Label>
          <Input
            value={layout.feedTitle ?? ""}
            onChange={(e) => set("feedTitle", e.target.value)}
            placeholder="e.g., Follow us on Instagram"
          />
        </div>
      </SubPageWrapper>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Layout Type</h3>
        <div className="grid grid-cols-2 gap-3">
          {([
            { value: "grid", label: "Grid", icon: LayoutGrid, desc: "Posts arranged in rows and columns" },
            { value: "slider", label: "Slider", icon: SlidersHorizontal, desc: "Posts in a horizontal carousel" },
          ] as const).map(({ value, label, icon: Icon, desc }) => (
            <button
              key={value}
              onClick={() => set("type", value)}
              className={`p-4 rounded-lg border-2 text-left transition-all ${
                layout.type === value
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40 bg-card"
              }`}
            >
              <Icon className={`h-6 w-6 mb-2 ${layout.type === value ? "text-primary" : "text-muted-foreground"}`} />
              <div className="font-semibold text-sm">{label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
            </button>
          ))}
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Configure</h3>
        <SubPageLink label="Columns & Rows" description={`${layout.columnsMode === "manual" ? layout.columns + " cols" : "Auto"} • ${layout.rows ?? 2} rows`} onClick={() => setSubPage("columns")} />
        {layout.type === "slider" && (
          <SubPageLink label="Slider Settings" description={`${layout.sliderSettings?.autoplay ? "Autoplay" : "Manual"} • ${layout.sliderSettings?.loop !== false ? "Loop" : "No loop"}`} onClick={() => setSubPage("slider")} />
        )}
        <SubPageLink label="Feed Title" description={layout.feedTitle ? `"${layout.feedTitle}"` : "None"} onClick={() => setSubPage("title")} />
      </div>
    </div>
  );
}

function SubPageWrapper({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-primary hover:underline font-medium">
        ← Back to Layout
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
      <span className="text-xs text-muted-foreground ml-2 flex items-center gap-1">{description} <span className="text-base leading-none">›</span></span>
    </button>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  );
}

function ToggleButtons({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex rounded-md border border-border overflow-hidden">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`flex-1 px-3 py-1.5 text-sm font-medium transition-colors ${
            value === opt.value
              ? "bg-primary text-primary-foreground"
              : "bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function SelectRow({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[140px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, label]) => (
          <SelectItem key={v} value={v}>{label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function NumberInput({ value, onChange, min = 0, max = 999, step = 1 }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <Input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(Number(e.target.value))}
      className="max-w-[100px]"
    />
  );
}

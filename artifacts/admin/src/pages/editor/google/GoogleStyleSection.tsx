import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SectionTitle, SelectRow, ColorRow } from "./controls";

export function GoogleStyleSection({ google, onChange }: { google: any; onChange: (path: string, value: any) => void }) {
  const style = google.style ?? {};
  const scheme = style.colorScheme ?? "light";
  const isDark = scheme === "dark";

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <SectionTitle>Theme</SectionTitle>
        <SelectRow
          label="Color scheme"
          value={scheme}
          onChange={(v) => onChange("style.colorScheme", v)}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <SectionTitle>Colors</SectionTitle>
        <ColorRow label="Background" value={style.bgColor ?? (isDark ? "#1f2937" : "#ffffff")} onChange={(v) => onChange("style.bgColor", v)} />
        <ColorRow label="Text" value={style.textColor ?? (isDark ? "#f3f4f6" : "#1f2937")} onChange={(v) => onChange("style.textColor", v)} />
        <ColorRow label="Accent / links" value={style.accentColor ?? "#4285f4"} onChange={(v) => onChange("style.accentColor", v)} />
        <ColorRow label="Stars" value={style.starColor ?? "#fbbc04"} onChange={(v) => onChange("style.starColor", v)} />
      </div>

      <Separator />

      <div className="space-y-2">
        <SectionTitle>Custom CSS</SectionTitle>
        <Label className="text-sm text-muted-foreground font-normal">Advanced — applied inside the widget container.</Label>
        <Textarea
          value={style.customCss ?? ""}
          onChange={(e) => onChange("style.customCss", e.target.value)}
          placeholder=".gr-card { border-radius: 16px; }"
          className="font-mono text-xs min-h-28"
        />
      </div>
    </div>
  );
}

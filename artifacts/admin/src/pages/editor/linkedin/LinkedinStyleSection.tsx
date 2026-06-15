import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SectionTitle, SelectRow, ColorRow } from "../google/controls";

export function LinkedinStyleSection({ linkedin, onChange }: { linkedin: any; onChange: (path: string, value: any) => void }) {
  const style = linkedin.style ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <SectionTitle>Theme</SectionTitle>
        <SelectRow
          label="Color scheme"
          value={style.colorScheme ?? "light"}
          onChange={(v) => onChange("style.colorScheme", v)}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
        <div className="space-y-3 pt-1">
          <ColorRow label="Background" value={style.bgColor ?? "#ffffff"} onChange={(v) => onChange("style.bgColor", v)} />
          <ColorRow label="Text" value={style.textColor ?? "#1a1a1a"} onChange={(v) => onChange("style.textColor", v)} />
          <ColorRow label="Accent" value={style.accentColor ?? "#0a66c2"} onChange={(v) => onChange("style.accentColor", v)} />
          <ColorRow label="Border" value={style.borderColor ?? "#e0e0e0"} onChange={(v) => onChange("style.borderColor", v)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm">Custom CSS</Label>
        <Textarea
          value={style.customCss ?? ""}
          placeholder=".lw-card { border-radius: 16px; }"
          className="font-mono text-xs min-h-24"
          onChange={(e) => onChange("style.customCss", e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Advanced — injected into the widget container.</p>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Check, AlertCircle } from "lucide-react";

interface SettingsSectionProps {
  config: any;
  onChange: (path: string, value: any) => void;
  widgetId: string;
}

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "it", label: "Italian" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "zh", label: "Chinese" },
];

function validateJs(js: string): { ok: boolean; message: string } {
  const text = js.trim();
  if (!text) return { ok: true, message: "No custom JavaScript to validate." };
  try {
    // Parse-only: checks syntax without executing the code.
    new Function(text);
    return { ok: true, message: "JavaScript syntax is valid." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Syntax error." };
  }
}

export function SettingsSection({ config, onChange, widgetId }: SettingsSectionProps) {
  const settings = config?.settings ?? {};
  const filters = config?.filters ?? {};
  const [subPage, setSubPage] = useState<"main" | "filters" | "sorting" | "js">("main");
  const [jsValidation, setJsValidation] = useState<{ ok: boolean; message: string } | null>(null);
  const [showKeyword, setShowKeyword] = useState<"show" | "hide">("show");
  const [keyword, setKeyword] = useState("");

  const set = (path: string, value: any) => onChange(`settings.${path}`, value);
  const setFilter = (key: string, value: any) => onChange(`filters.${key}`, value);

  if (subPage === "filters") {
    const showTerms = filters.showTerms ?? [];
    const hideTerms = filters.hideTerms ?? [];

    const addKeyword = () => {
      if (!keyword.trim()) return;
      if (showKeyword === "show") {
        setFilter("showTerms", [...showTerms, keyword.trim()]);
      } else {
        setFilter("hideTerms", [...hideTerms, keyword.trim()]);
      }
      setKeyword("");
    };

    const removeShowTerm = (i: number) => setFilter("showTerms", showTerms.filter((_: string, idx: number) => idx !== i));
    const removeHideTerm = (i: number) => setFilter("hideTerms", hideTerms.filter((_: string, idx: number) => idx !== i));

    return (
      <SubPageWrapper title="Content Filters" onBack={() => setSubPage("main")}>
        <div className="space-y-5">
          <div>
            <Label className="text-sm font-semibold uppercase tracking-wider mb-2 block">Show Posts Containing</Label>
            <div className="space-y-1.5 mb-2">
              {showTerms.map((term: string, i: number) => (
                <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 text-sm">
                  <span className="flex-1 text-green-800 dark:text-green-200">{term}</span>
                  <button onClick={() => removeShowTerm(i)} className="text-green-600 hover:text-red-500 transition-colors">×</button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold uppercase tracking-wider mb-2 block">Hide Posts Containing</Label>
            <div className="space-y-1.5 mb-2">
              {hideTerms.map((term: string, i: number) => (
                <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-sm">
                  <span className="flex-1 text-red-800 dark:text-red-200">{term}</span>
                  <button onClick={() => removeHideTerm(i)} className="text-red-600 hover:text-red-700 transition-colors">×</button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <select
              className="px-2 py-1.5 rounded-md border border-border bg-background text-sm"
              value={showKeyword}
              onChange={(e) => setShowKeyword(e.target.value as "show" | "hide")}
            >
              <option value="show">Show</option>
              <option value="hide">Hide</option>
            </select>
            <Input
              className="flex-1"
              placeholder="Keyword or hashtag"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addKeyword()}
            />
            <button
              onClick={addKeyword}
              disabled={!keyword.trim()}
              className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
            >
              Add
            </button>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Total Posts to Display</Label>
              <p className="text-xs text-muted-foreground mt-0.5">0 means unlimited</p>
            </div>
            <Input
              type="number"
              min={0}
              value={filters.maxPosts ?? 0}
              onChange={(e) => setFilter("maxPosts", Number(e.target.value))}
              className="w-20"
            />
          </div>
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "sorting") {
    return (
      <SubPageWrapper title="Post Sorting" onBack={() => setSubPage("main")}>
        <div className="space-y-3">
          {([
            { value: "date", label: "Publication Date", desc: "Most recent posts shown first" },
            { value: "source_position", label: "Source List Position", desc: "Posts ordered by the source they come from" },
          ] as const).map(({ value, label, desc }) => (
            <button
              key={value}
              onClick={() => onChange("sorting", value)}
              className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                (config?.sorting ?? "date") === value
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40 bg-card"
              }`}
            >
              <div className="font-semibold text-sm mb-0.5">{label}</div>
              <div className="text-xs text-muted-foreground">{desc}</div>
            </button>
          ))}
        </div>
      </SubPageWrapper>
    );
  }

  if (subPage === "js") {
    return (
      <SubPageWrapper title="Custom JavaScript" onBack={() => setSubPage("main")}>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Custom JavaScript runs after the widget loads. Access the widget container via <code className="bg-muted px-1 rounded">window.instawidget</code>.
          </p>
          <Textarea
            className="font-mono text-sm min-h-[200px]"
            placeholder="// Your code here"
            value={settings.customJs ?? ""}
            onChange={(e) => { set("customJs", e.target.value); setJsValidation(null); }}
          />
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setJsValidation(validateJs(settings.customJs ?? ""))}
            >
              Validate
            </Button>
            {jsValidation && (
              <span className={`flex items-center gap-1 text-xs ${jsValidation.ok ? "text-green-600" : "text-destructive"}`}>
                {jsValidation.ok ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                {jsValidation.message}
              </span>
            )}
          </div>
        </div>
      </SubPageWrapper>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Language</h3>
        <Select value={settings.language ?? "en"} onValueChange={(v) => set("language", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((l) => (
              <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Content</h3>
        <SubPageLink label="Content Filters" description={`${(filters.showTerms ?? []).length + (filters.hideTerms ?? []).length} keyword${(filters.showTerms ?? []).length + (filters.hideTerms ?? []).length !== 1 ? "s" : ""}`} onClick={() => setSubPage("filters")} />
        <SubPageLink label="Post Sorting" description={config?.sorting === "source_position" ? "Source Position" : "Publication Date"} onClick={() => setSubPage("sorting")} />
      </div>

      <Separator />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">Advanced</h3>
        <SubPageLink label="Custom JavaScript" description={settings.customJs ? "Custom code active" : "None"} onClick={() => setSubPage("js")} />
      </div>
    </div>
  );
}

function SubPageWrapper({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-primary hover:underline font-medium">
        ← Back to Settings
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

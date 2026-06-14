import { Separator } from "@/components/ui/separator";
import { SectionTitle, SelectRow, SliderRow, TextRow, ToggleRow } from "./controls";

export function GoogleLayoutSection({ google, onChange }: { google: any; onChange: (path: string, value: any) => void }) {
  const layout = google.layout ?? {};
  const header = google.header ?? {};
  const slider = layout.sliderSettings ?? {};
  const type = layout.type ?? "grid";

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <SectionTitle>Layout</SectionTitle>
        <SelectRow
          label="Layout type"
          value={type}
          onChange={(v) => onChange("layout.type", v)}
          options={[
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" },
            { value: "carousel", label: "Carousel" },
            { value: "badge", label: "Badge (summary only)" },
          ]}
        />

        {type === "grid" && (
          <SelectRow
            label="Columns"
            value={String(layout.columns ?? 3)}
            onChange={(v) => onChange("layout.columns", Number(v))}
            options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} column${n > 1 ? "s" : ""}` }))}
          />
        )}

        {type === "carousel" && (
          <ToggleRow
            label="Show arrows"
            hint="Navigation buttons for the carousel"
            checked={slider.arrows !== false}
            onChange={(v) => onChange("layout.sliderSettings.arrows", v)}
          />
        )}

        {type !== "badge" && (
          <>
            <SliderRow label="Max reviews" value={layout.maxReviews ?? 6} min={1} max={12} onChange={(v) => onChange("layout.maxReviews", v)} />
            <TextRow label="Gap between cards" value={layout.gap ?? "16px"} placeholder="16px" onChange={(v) => onChange("layout.gap", v)} />
            <TextRow label="Width" value={layout.width ?? "100%"} placeholder="100%" onChange={(v) => onChange("layout.width", v)} />
          </>
        )}
      </div>

      <Separator />

      <div className="space-y-2">
        <SectionTitle>Header</SectionTitle>
        <ToggleRow label="Show header" hint="Overall rating block above the reviews" checked={header.show !== false} onChange={(v) => onChange("header.show", v)} />
        {header.show !== false && (
          <div className="pl-1 space-y-1 border-l-2 border-border ml-1">
            <div className="pl-3 space-y-1">
              <ToggleRow label="Overall rating" checked={header.showOverallRating !== false} onChange={(v) => onChange("header.showOverallRating", v)} />
              <ToggleRow label="Review count" checked={header.showReviewCount !== false} onChange={(v) => onChange("header.showReviewCount", v)} />
              <ToggleRow label="“Write a review” button" checked={header.showWriteReview !== false} onChange={(v) => onChange("header.showWriteReview", v)} />
              <ToggleRow label="“View on Google” button" checked={header.showViewOnGoogle !== false} onChange={(v) => onChange("header.showViewOnGoogle", v)} />
              <div className="pt-2">
                <TextRow label="Custom title" value={header.title ?? ""} placeholder="Defaults to the place name" onChange={(v) => onChange("header.title", v)} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

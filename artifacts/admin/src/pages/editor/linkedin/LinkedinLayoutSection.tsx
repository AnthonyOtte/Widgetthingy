import { SectionTitle, SelectRow, SliderRow, TextRow, ToggleRow } from "../google/controls";

export function LinkedinLayoutSection({ linkedin, onChange }: { linkedin: any; onChange: (path: string, value: any) => void }) {
  const layout = linkedin.layout ?? {};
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
            { value: "masonry", label: "Masonry" },
          ]}
        />

        {(type === "grid" || type === "masonry") && (
          <SelectRow
            label="Columns"
            value={String(layout.columns ?? 3)}
            onChange={(v) => onChange("layout.columns", Number(v))}
            options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} column${n > 1 ? "s" : ""}` }))}
          />
        )}

        {type === "carousel" && (
          <>
            <ToggleRow
              label="Show arrows"
              hint="Navigation buttons for the carousel"
              checked={slider.arrows !== false}
              onChange={(v) => onChange("layout.sliderSettings.arrows", v)}
            />
            <ToggleRow
              label="Loop"
              hint="Wrap around to the start after the last post"
              checked={slider.loop !== false}
              onChange={(v) => onChange("layout.sliderSettings.loop", v)}
            />
            <ToggleRow
              label="Autoplay"
              checked={slider.autoplay === true}
              onChange={(v) => onChange("layout.sliderSettings.autoplay", v)}
            />
            {slider.autoplay === true && (
              <SliderRow
                label="Autoplay interval"
                value={slider.autoplayInterval ?? 4000}
                min={1000}
                max={10000}
                step={500}
                suffix="ms"
                onChange={(v) => onChange("layout.sliderSettings.autoplayInterval", v)}
              />
            )}
          </>
        )}

        <SliderRow label="Max posts" value={layout.maxPosts ?? 9} min={1} max={24} onChange={(v) => onChange("layout.maxPosts", v)} />
        <TextRow label="Gap between cards" value={layout.gap ?? "16px"} placeholder="16px" onChange={(v) => onChange("layout.gap", v)} />
        <TextRow label="Width" value={layout.width ?? "100%"} placeholder="100%" onChange={(v) => onChange("layout.width", v)} />
      </div>
    </div>
  );
}

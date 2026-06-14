import { Separator } from "@/components/ui/separator";
import { SectionTitle, ToggleRow, SliderRow } from "./controls";

export function GoogleCardSection({ google, onChange }: { google: any; onChange: (path: string, value: any) => void }) {
  const card = google.card ?? {};
  const elements = card.elements ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <SectionTitle>Card Elements</SectionTitle>
        <ToggleRow label="Reviewer photo" checked={elements.authorPhoto !== false} onChange={(v) => onChange("card.elements.authorPhoto", v)} />
        <ToggleRow label="Reviewer name" checked={elements.authorName !== false} onChange={(v) => onChange("card.elements.authorName", v)} />
        <ToggleRow label="Star rating" checked={elements.stars !== false} onChange={(v) => onChange("card.elements.stars", v)} />
        <ToggleRow label="Date" checked={elements.date !== false} onChange={(v) => onChange("card.elements.date", v)} />
        <ToggleRow label="Review text" checked={elements.reviewText !== false} onChange={(v) => onChange("card.elements.reviewText", v)} />
        <ToggleRow label="Google logo" checked={elements.googleLogo !== false} onChange={(v) => onChange("card.elements.googleLogo", v)} />
      </div>

      <Separator />

      <div className="space-y-4">
        <SectionTitle>Card Style</SectionTitle>
        <SliderRow
          label="Review text length"
          value={card.textMaxLength ?? 240}
          min={80}
          max={600}
          step={20}
          suffix=" chars"
          onChange={(v) => onChange("card.textMaxLength", v)}
        />
        <ToggleRow label="Card border" hint="Outline around each review card" checked={card.border !== false} onChange={(v) => onChange("card.border", v)} />
      </div>
    </div>
  );
}

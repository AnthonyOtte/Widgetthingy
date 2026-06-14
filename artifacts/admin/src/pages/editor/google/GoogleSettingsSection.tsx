import { Separator } from "@/components/ui/separator";
import { SectionTitle, SelectRow } from "./controls";

export function GoogleSettingsSection({ google, onChange }: { google: any; onChange: (path: string, value: any) => void }) {
  const sorting = google.sorting ?? "relevant";
  const minRating = google.filters?.minRating ?? 0;
  const language = google.settings?.language ?? "en";

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <SectionTitle>Reviews</SectionTitle>
        <SelectRow
          label="Sort by"
          value={sorting}
          onChange={(v) => onChange("sorting", v)}
          options={[
            { value: "relevant", label: "Most relevant" },
            { value: "newest", label: "Newest first" },
            { value: "highest", label: "Highest rated" },
            { value: "lowest", label: "Lowest rated" },
          ]}
        />
        <SelectRow
          label="Minimum rating"
          value={String(minRating)}
          onChange={(v) => onChange("filters.minRating", Number(v))}
          options={[
            { value: "0", label: "Show all reviews" },
            { value: "3", label: "3 stars & up" },
            { value: "4", label: "4 stars & up" },
            { value: "5", label: "5 stars only" },
          ]}
        />
      </div>

      <Separator />

      <div className="space-y-4">
        <SectionTitle>Localization</SectionTitle>
        <SelectRow
          label="Review language"
          value={language}
          onChange={(v) => onChange("settings.language", v)}
          options={[
            { value: "en", label: "English" },
            { value: "es", label: "Spanish" },
            { value: "fr", label: "French" },
            { value: "de", label: "German" },
            { value: "pt", label: "Portuguese" },
            { value: "it", label: "Italian" },
            { value: "nl", label: "Dutch" },
            { value: "ja", label: "Japanese" },
          ]}
        />
      </div>
    </div>
  );
}

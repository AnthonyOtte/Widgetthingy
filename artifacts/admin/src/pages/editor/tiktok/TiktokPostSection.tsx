import { Separator } from "@/components/ui/separator";
import { SectionTitle, SelectRow, SliderRow, ToggleRow } from "../google/controls";

export function TiktokPostSection({ tiktok, onChange }: { tiktok: any; onChange: (path: string, value: any) => void }) {
  const post = tiktok.post ?? {};
  const el = post.elements ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionTitle>Post Elements</SectionTitle>
        <ToggleRow label="Cover thumbnail" checked={el.cover !== false} onChange={(v) => onChange("post.elements.cover", v)} />
        <ToggleRow label="Caption" checked={el.caption !== false} onChange={(v) => onChange("post.elements.caption", v)} />
        <ToggleRow label="Author" checked={el.author !== false} onChange={(v) => onChange("post.elements.author", v)} />
        <ToggleRow label="Date" checked={el.date !== false} onChange={(v) => onChange("post.elements.date", v)} />
        <ToggleRow label="Views" checked={el.views !== false} onChange={(v) => onChange("post.elements.views", v)} />
        <ToggleRow label="Likes" checked={el.likes !== false} onChange={(v) => onChange("post.elements.likes", v)} />
        <ToggleRow label="Comments" checked={el.comments !== false} onChange={(v) => onChange("post.elements.comments", v)} />
        <ToggleRow label="TikTok logo" checked={el.tiktokLogo !== false} onChange={(v) => onChange("post.elements.tiktokLogo", v)} />
      </div>

      <Separator />

      <div className="space-y-4">
        <SectionTitle>Content</SectionTitle>
        <SelectRow
          label="Cover aspect ratio"
          value={post.aspectRatio ?? "9:16"}
          onChange={(v) => onChange("post.aspectRatio", v)}
          options={[
            { value: "9:16", label: "Portrait (9:16)" },
            { value: "1:1", label: "Square (1:1)" },
          ]}
        />
        <SliderRow
          label="Caption max length"
          value={post.captionMaxLength ?? 120}
          min={40}
          max={400}
          step={10}
          suffix=" chars"
          onChange={(v) => onChange("post.captionMaxLength", v)}
        />
        <SelectRow
          label="Click action"
          value={post.clickAction ?? "tiktok"}
          onChange={(v) => onChange("post.clickAction", v)}
          options={[
            { value: "tiktok", label: "Open video on TikTok" },
            { value: "none", label: "No action" },
          ]}
        />
      </div>
    </div>
  );
}

import { Separator } from "@/components/ui/separator";
import { SectionTitle, SelectRow, SliderRow, ToggleRow } from "../google/controls";

export function LinkedinPostSection({ linkedin, onChange }: { linkedin: any; onChange: (path: string, value: any) => void }) {
  const post = linkedin.post ?? {};
  const el = post.elements ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionTitle>Post Elements</SectionTitle>
        <ToggleRow label="Author avatar" checked={el.authorAvatar !== false} onChange={(v) => onChange("post.elements.authorAvatar", v)} />
        <ToggleRow label="Author name" checked={el.authorName !== false} onChange={(v) => onChange("post.elements.authorName", v)} />
        <ToggleRow label="Date" checked={el.date !== false} onChange={(v) => onChange("post.elements.date", v)} />
        <ToggleRow label="Text" checked={el.text !== false} onChange={(v) => onChange("post.elements.text", v)} />
        <ToggleRow label="Media" hint="Images and video thumbnails" checked={el.media !== false} onChange={(v) => onChange("post.elements.media", v)} />
        <ToggleRow label="Likes" checked={el.likes !== false} onChange={(v) => onChange("post.elements.likes", v)} />
        <ToggleRow label="Comments" checked={el.comments !== false} onChange={(v) => onChange("post.elements.comments", v)} />
        <ToggleRow label="Reposts" checked={el.reposts !== false} onChange={(v) => onChange("post.elements.reposts", v)} />
        <ToggleRow label="LinkedIn logo" checked={el.linkedinLogo !== false} onChange={(v) => onChange("post.elements.linkedinLogo", v)} />
      </div>

      <Separator />

      <div className="space-y-4">
        <SectionTitle>Content</SectionTitle>
        <SliderRow
          label="Text max length"
          value={post.textMaxLength ?? 280}
          min={60}
          max={1000}
          step={20}
          suffix=" chars"
          onChange={(v) => onChange("post.textMaxLength", v)}
        />
        <SelectRow
          label="Click action"
          value={post.clickAction ?? "linkedin"}
          onChange={(v) => onChange("post.clickAction", v)}
          options={[
            { value: "linkedin", label: "Open post on LinkedIn" },
            { value: "none", label: "No action" },
          ]}
        />
      </div>
    </div>
  );
}

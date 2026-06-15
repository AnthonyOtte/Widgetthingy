import { SectionTitle, TextRow, ToggleRow } from "../google/controls";

export function LinkedinHeaderSection({ linkedin, onChange }: { linkedin: any; onChange: (path: string, value: any) => void }) {
  const header = linkedin.header ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionTitle>Header</SectionTitle>
        <ToggleRow label="Show header" hint="Company block above the posts" checked={header.show !== false} onChange={(v) => onChange("header.show", v)} />
        {header.show !== false && (
          <div className="pl-1 space-y-1 border-l-2 border-border ml-1">
            <div className="pl-3 space-y-1">
              <ToggleRow label="Logo" checked={header.showLogo !== false} onChange={(v) => onChange("header.showLogo", v)} />
              <ToggleRow label="Name" checked={header.showName !== false} onChange={(v) => onChange("header.showName", v)} />
              <ToggleRow label="Tagline" checked={header.showTagline !== false} onChange={(v) => onChange("header.showTagline", v)} />
              <ToggleRow label="Follower count" checked={header.showFollowers !== false} onChange={(v) => onChange("header.showFollowers", v)} />
              <ToggleRow label="“Follow” button" checked={header.showFollowButton !== false} onChange={(v) => onChange("header.showFollowButton", v)} />
              <div className="pt-2">
                <TextRow label="Custom title" value={header.title ?? ""} placeholder="Defaults to the company name" onChange={(v) => onChange("header.title", v)} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

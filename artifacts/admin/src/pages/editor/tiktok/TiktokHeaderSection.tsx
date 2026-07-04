import { SectionTitle, TextRow, ToggleRow } from "../google/controls";

export function TiktokHeaderSection({ tiktok, onChange }: { tiktok: any; onChange: (path: string, value: any) => void }) {
  const header = tiktok.header ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionTitle>Header</SectionTitle>
        <ToggleRow label="Show header" hint="Account block above the posts" checked={header.show !== false} onChange={(v) => onChange("header.show", v)} />
        {header.show !== false && (
          <div className="pl-1 space-y-1 border-l-2 border-border ml-1">
            <div className="pl-3 space-y-1">
              <ToggleRow label="Avatar" checked={header.showAvatar !== false} onChange={(v) => onChange("header.showAvatar", v)} />
              <ToggleRow label="Name" checked={header.showName !== false} onChange={(v) => onChange("header.showName", v)} />
              <ToggleRow label="Handle" checked={header.showHandle !== false} onChange={(v) => onChange("header.showHandle", v)} />
              <ToggleRow label="Follower count" checked={header.showFollowers !== false} onChange={(v) => onChange("header.showFollowers", v)} />
              <ToggleRow label="“Follow” button" checked={header.showFollowButton !== false} onChange={(v) => onChange("header.showFollowButton", v)} />
              <div className="pt-2">
                <TextRow label="Custom title" value={header.title ?? ""} placeholder="Defaults to the account name" onChange={(v) => onChange("header.title", v)} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

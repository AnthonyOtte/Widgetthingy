import { SectionTitle, ToggleRow } from "../google/controls";

export function TiktokSettingsSection({ tiktok, onChange }: { tiktok: any; onChange: (path: string, value: any) => void }) {
  const settings = tiktok.settings ?? {};

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionTitle>Settings</SectionTitle>
        <ToggleRow
          label="Show branding"
          hint="Small “Powered by” credit beneath the feed"
          checked={settings.showBranding !== false}
          onChange={(v) => onChange("settings.showBranding", v)}
        />
      </div>
    </div>
  );
}

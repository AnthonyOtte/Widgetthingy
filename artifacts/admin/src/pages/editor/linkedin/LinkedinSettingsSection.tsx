import { SectionTitle, ToggleRow } from "../google/controls";

export function LinkedinSettingsSection({ linkedin, onChange }: { linkedin: any; onChange: (path: string, value: any) => void }) {
  const settings = linkedin.settings ?? {};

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

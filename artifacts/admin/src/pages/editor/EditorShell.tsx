import { useState } from "react";
import { Link } from "wouter";

export interface EditorTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface EditorShellProps {
  widgetName: string;
  typeLabel: string;
  tabs: EditorTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onPublish: () => void;
  isPublishing: boolean;
  isDirty: boolean;
  saved: boolean;
  embedCode: string;
  children: React.ReactNode;
  preview: React.ReactNode;
}

export function EditorShell({
  widgetName,
  typeLabel,
  tabs,
  activeTab,
  onTabChange,
  onPublish,
  isPublishing,
  isDirty,
  saved,
  embedCode,
  children,
  preview,
}: EditorShellProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmbed = () => {
    navigator.clipboard.writeText(embedCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const activeLabel = tabs.find((t) => t.id === activeTab)?.label ?? "";

  return (
    <div className="app-body" style={{ height: "100vh" }}>
      <div className="app-shell">
        {/* Sidebar */}
        <aside className="app-sidebar">
          <div className="widget-head">
            <Link href="/dashboard" className="back-btn">
              ‹
            </Link>
            <div>
              <div className="widget-label">{typeLabel}</div>
              <div className="widget-name">{widgetName}</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            {tabs.map(({ id: tabId, label, icon: Icon }) => (
              <button
                key={tabId}
                className={activeTab === tabId ? "active" : ""}
                onClick={() => onTabChange(tabId)}
              >
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <button className="copy-code-mini" onClick={handleCopyEmbed}>
              {copied ? "✓ Copied!" : "▣ Copy Embed Code"}
            </button>
          </div>
        </aside>

        {/* Config panel */}
        <main className="app-main">
          <div className="app-topbar">
            <h1>{activeLabel}</h1>
            <div className="top-actions">
              {isDirty && !saved && <span className="change-note">Unpublished changes</span>}
              <button
                className={`publish-btn${isPublishing || (!isDirty && !saved) ? " muted" : ""}`}
                onClick={onPublish}
                disabled={isPublishing || !isDirty}
              >
                {saved ? "✓ Saved" : isPublishing ? "Saving…" : "▣ Publish"}
              </button>
            </div>
          </div>
          <div className="content-area">
            <div className="content-narrow">{children}</div>
          </div>
        </main>

        {/* Preview panel */}
        <aside className="app-preview">
          <div className="preview-top">
            <span className="eye">◉</span> Preview
          </div>
          <div className="preview-content">
            <div className="preview-window">
              <div className="preview-title">
                <span className="dot-red"></span>
                <span className="dot-yellow"></span>
                <span className="dot-green"></span>
                <span>Live widget preview</span>
              </div>
              <div className="preview-body">{preview}</div>
            </div>
            <div className="embed-box">
              <div className="embed-head">
                <span>Embed code</span>
                <button className="copy-link" onClick={handleCopyEmbed}>
                  {copied ? "✓ Copied" : "▣ Copy"}
                </button>
              </div>
              <div className="code-box">{embedCode}</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

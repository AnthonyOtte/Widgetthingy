import { ReactNode } from "react";

export function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-foreground mb-2 px-0.5">{title}</p>
      <div className="rounded-lg border border-border overflow-hidden bg-card">
        {children}
      </div>
    </div>
  );
}

export function PanelNavRow({
  label,
  value,
  onClick,
}: {
  label: string;
  value?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors text-left border-b border-border last:border-b-0 focus-visible:outline-none"
    >
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className="text-sm text-muted-foreground flex items-center gap-1">
        {value && <span>{value}</span>}
        <span className="text-base leading-none ml-0.5">›</span>
      </span>
    </button>
  );
}

export function PanelControlRow({
  label,
  inputId,
  hint,
  children,
}: {
  label: string;
  inputId?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border last:border-b-0 bg-card">
      <div className="min-w-0 mr-4">
        {inputId ? (
          <label htmlFor={inputId} className="text-sm text-foreground cursor-pointer">{label}</label>
        ) : (
          <span className="text-sm text-foreground">{label}</span>
        )}
        {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

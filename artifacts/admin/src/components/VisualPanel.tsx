interface VisualPanelProps {
  title: string;
  sidebarItems: string[];
  chipLabel: string;
}

export function VisualPanel({ title, sidebarItems, chipLabel }: VisualPanelProps) {
  return (
    <div className="visual-panel reveal visual-float">
      <div className="visual-top">
        <span /><span /><span />
        <strong>{title}</strong>
      </div>
      <div className="visual-grid">
        <div className="visual-sidebar">
          {sidebarItems.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <div className="visual-main">
          <div className="visual-chip">{chipLabel}</div>
          <svg className="flow-svg" viewBox="0 0 480 240" aria-hidden="true">
            <path
              className="draw-line slow"
              d="M34 168 C96 76, 169 212, 240 112 S378 38, 446 126"
              fill="none"
              stroke="#5544e8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              className="draw-line"
              d="M44 82 H176 M44 118 H146 M44 154 H210"
              fill="none"
              stroke="#25d366"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.72"
            />
            <circle className="pulse-dot" cx="240" cy="112" r="12" fill="#25d366" />
            <circle className="pulse-dot second" cx="446" cy="126" r="10" fill="#7b61ff" />
          </svg>
        </div>
      </div>
    </div>
  );
}

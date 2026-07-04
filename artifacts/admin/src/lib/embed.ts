// Base URL used in the copyable embed snippet shown to customers. This must be
// the public published domain (widgetthingy.com), NOT the Replit dev/preview
// origin, so the code customers paste into their site points at production.
// Override at build time with VITE_EMBED_BASE_URL if the domain ever changes.
const DEFAULT_EMBED_BASE_URL = "https://widgetthingy.com";

export const EMBED_BASE_URL = (
  import.meta.env.VITE_EMBED_BASE_URL || DEFAULT_EMBED_BASE_URL
).replace(/\/$/, "");

export function buildEmbedCode(widgetId: string): string {
  return `<script src="${EMBED_BASE_URL}/api/widget.js" data-widget-id="${widgetId}"></script>`;
}

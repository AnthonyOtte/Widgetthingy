---
name: Admin design-system restyle
description: How the marketing/app design CSS is applied uniformly across admin pages, and why the editor shell restyle covers all widget types.
---

# Admin design system (design.css)

`artifacts/admin/src/styles/design.css` holds a STANDALONE class-based design system (marketing + app). Pages opt in by wrapping in the right frame; there is no per-page CSS.

Frames:
- Public/auth pages → `MarketingLayout` (site nav + `marketing-card`, etc.).
- Signed-in app pages (dashboard, create, account) → `DashboardLayout` (`.dashboard-shell` navy `.dash-sidebar` + `.dash-main`). `active` prop highlights a nav item; pass `"account"` (no matching nav) to highlight nothing.
- Widget editor → `EditorShell` renders the design's `.app-shell` 3-pane frame (navy `.app-sidebar` tab nav, `.app-topbar` + `.publish-btn`, `.app-preview` with `.preview-window` + `.embed-box`).

**Key structural fact:** `EditorShell` is fully decoupled from per-type editor logic (Instagram/Google/TikTok/LinkedIn editors just pass props + children into the shell). So restyling the SHELL makes ALL widget-type editors uniform without touching each editor.

**Why:** requirement was "match the attached design exactly across all pages." Adding classes to `design.css` is additive; new fields/pages just reuse existing classes.

**Known drift (intentional):**
- Editor section internals (SourcesSection, etc.) keep their shadcn styling inside the framed `.content-area` — only the shell was converted.
- `/create` (`CreateWidget`) matches the design's create-grid which has NO name field, so widgets get fixed template default names (no rename UI currently exists). This is a functional reduction vs the old create-with-name dialog, accepted to match the design.
- Sign-out uses end-user `logoutUser()` (not admin `useLogout`) because the app is gated by `UserGate` (end-user session), which is the correct auth boundary.

import { defineConfig, type Plugin } from "vite";
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";

// The api-server serves a committed copy of this bundle from
// artifacts/api-server/widget-bundle/widget.js (the widget's own dist/ is
// gitignored). Keep that copy in lockstep so a freshly built widget is what
// actually gets served by /api/widget.js — otherwise new widget types render
// with the stale bundle.
function syncToApiServer(): Plugin {
  return {
    name: "sync-widget-to-api-server",
    closeBundle() {
      const src = resolve(__dirname, "dist/widget.js");
      const dest = resolve(__dirname, "../api-server/widget-bundle/widget.js");
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(src, dest);
      console.log(`[widget] synced bundle → ${dest}`);
    },
  };
}

export default defineConfig({
  build: {
    lib: {
      entry: "./src/widget.ts",
      name: "InstaWidget",
      fileName: "widget",
      formats: ["iife"],
    },
    outDir: "./dist",
    emptyOutDir: true,
    minify: true,
    rollupOptions: {
      output: {
        entryFileNames: "widget.js",
      },
    },
  },
  plugins: [syncToApiServer()],
});

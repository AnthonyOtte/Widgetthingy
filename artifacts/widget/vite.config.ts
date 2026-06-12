import { defineConfig } from "vite";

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
});

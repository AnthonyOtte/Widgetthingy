import { Router } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const router = Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// GET /widget.js - serve compiled widget bundle
router.get("/widget.js", (req, res) => {
  // Look for the built widget bundle
  const bundlePaths = [
    // Bundled production layout: __dirname is the esbuild `dist/` output dir,
    // so the committed bundle sits one level up in `widget-bundle/`.
    path.join(__dirname, "../widget-bundle/widget.js"),
    // Source-tree layout (e.g. running from `src/routes/`).
    path.join(__dirname, "../../widget-bundle/widget.js"),
    path.join(process.cwd(), "widget-bundle/widget.js"),
    path.join(process.cwd(), "../widget/dist/widget.js"),
    path.join(__dirname, "../../../../../artifacts/widget/dist/widget.js"),
  ];

  for (const bundlePath of bundlePaths) {
    if (fs.existsSync(bundlePath)) {
      res.setHeader("Content-Type", "application/javascript");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.sendFile(bundlePath);
    }
  }

  // Fallback: serve a minimal stub so embeds don't break
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.send(`
(function() {
  var scripts = document.querySelectorAll('script[data-widget-id]');
  scripts.forEach(function(script) {
    var id = script.getAttribute('data-widget-id');
    var container = document.createElement('div');
    container.id = 'instawidget-' + id;
    container.style.cssText = 'padding:16px;text-align:center;color:#666;font-family:sans-serif;';
    container.textContent = 'Widget loading... (bundle not yet built)';
    script.parentNode.insertBefore(container, script.nextSibling);
  });
})();
  `.trim());
});

export default router;

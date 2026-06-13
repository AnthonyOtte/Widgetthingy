import { Router, type Request, type Response } from "express";
import path from "path";
import fs from "node:fs";
import { fileURLToPath } from "url";

const router = Router();

// Resolve relative to the compiled bundle (dist/index.mjs → ..\legal\).
// This is consistent in both dev (CWD = artifacts/api-server) and
// production (CWD = workspace root).
const legalDir = path.join(fileURLToPath(new URL("..", import.meta.url)), "legal");

function sendLegal(file: string) {
  return (_req: Request, res: Response) => {
    const filePath = path.join(legalDir, file);
    try {
      const content = fs.readFileSync(filePath);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(content);
    } catch {
      res.status(404).send("Not found");
    }
  };
}

router.get("/privacy", sendLegal("privacy.html"));
router.get("/terms", sendLegal("terms.html"));
router.get("/datadeletion", sendLegal("datadeletion.html"));

export default router;

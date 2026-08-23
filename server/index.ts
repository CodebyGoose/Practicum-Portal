import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import express from "express";
import { createApp } from "./app";
import { ensureDbTables } from "./db";

const port = Number(process.env.PORT ?? 3001);

async function main() {
  if (process.env.DATABASE_URL) {
    try {
      await ensureDbTables();
      console.log("PostgreSQL database tables verified.");
    } catch (err) {
      console.warn("Warning: Could not verify database tables on startup:", err);
    }
  } else {
    console.warn("DATABASE_URL is not set. Please set it in your .env file.");
  }

  const app = createApp();

  // Local production mode: serve the built SPA from dist/ alongside the
  // API. The Vercel entrypoint (api/index.ts) deliberately skips this —
  // there Vercel's static hosting serves the SPA.
  const distDir = path.resolve(process.cwd(), "dist");
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        res.sendFile(path.join(distDir, "index.html"));
        return;
      }
      next();
    });
  } else {
    console.warn("dist/ not found — run `npm run build` first, or use `npm run dev` for development.");
  }

  app.listen(port, () => {
    console.log(`App listening on http://localhost:${port}`);
  });
}

void main();
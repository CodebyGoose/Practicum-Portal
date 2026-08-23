import express from "express";
import { clerkMiddleware } from "@clerk/express";
import multer from "multer";
import { ensureDbTables } from "./db";
import meRouter from "./routes/me";
import overviewRouter from "./routes/overview";
import usersRouter from "./routes/users";
import sitesRouter from "./routes/sites";
import invitationsRouter from "./routes/invitations";
import announcementsRouter from "./routes/announcements";
import attendanceRouter from "./routes/attendance";
import checkInRouter from "./routes/check-in";
import checkOutRouter from "./routes/check-out";
import reportsRouter from "./routes/reports";
import uploadRouter from "./routes/upload";
import webhooksRouter from "./routes/webhooks";

export function createApp(options: { ensureDb?: boolean } = {}) {
  const app = express();

  if (options.ensureDb) {
    let dbInitPromise: Promise<void> | null = null;
    app.use((_req, _res, next) => {
      if (!dbInitPromise) {
        dbInitPromise = ensureDbTables().catch((err) => {
          console.error("Failed to initialize database tables:", err);
        });
      }
      dbInitPromise.then(() => next()).catch(next);
    });
  }

  const publishableKey = process.env.CLERK_PUBLISHABLE_KEY || process.env.VITE_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  app.use(clerkMiddleware({ publishableKey, secretKey }));

  // Clerk webhooks need the raw JSON body for signature verification, so this
  // route is registered before the global JSON parser.
  app.post("/api/webhooks/clerk", express.raw({ type: "application/json" }), webhooksRouter);

  app.use(express.json({ limit: "1mb" }));

  app.use("/api/me", meRouter);
  app.use("/api/overview", overviewRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/sites", sitesRouter);
  app.use("/api/invitations", invitationsRouter);
  app.use("/api/announcements", announcementsRouter);

  // Mounted before the attendance router so /check-in and /check-out aren't
  // swallowed by the collection-style GET route.
  app.post("/api/attendance/check-in", checkInRouter);
  app.post("/api/attendance/check-out", checkOutRouter);
  app.use("/api/attendance", attendanceRouter);

  // Same ordering trick for the file upload endpoint.
  app.post("/api/reports/upload", uploadRouter);
  app.use("/api/reports", reportsRouter);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err instanceof multer.MulterError) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 4MB)." : err.message;
      res.status(400).json({ error: message });
      return;
    }
    const status = typeof (err as { status?: unknown })?.status === "number" ? (err as { status: number }).status : 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: (err as Error)?.message ?? "Internal server error." });
  });

  return app;
}
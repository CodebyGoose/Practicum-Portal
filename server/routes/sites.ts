import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { db, sites, formatDoc, formatDocs } from "../db";
import { siteCreateSchema, firstZodMessage } from "../lib/validations";
import { asc } from "drizzle-orm";

const router = Router();

/** GET /api/sites — visible to any authenticated user (e.g. for invite forms). */
router.get("/", requireAuth, async (_req, res, next) => {
  try {
    const results = await db.select().from(sites).orderBy(asc(sites.name));
    res.json({ sites: formatDocs(results) });
  } catch (err) {
    next(err);
  }
});

/** POST /api/sites — admin and professors can register a host company and its geofence. */
router.post("/", requireRole("admin", "professor"), async (req, res, next) => {
  try {
    const parsed = siteCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const [newSite] = await db.insert(sites).values(parsed.data).returning();
    res.status(201).json({ site: formatDoc(newSite) });
  } catch (err) {
    next(err);
  }
});

export default router;
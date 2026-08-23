import { Router } from "express";
import { requireRole } from "../middleware/auth";
import { db, attendance, sites, formatDoc } from "../db";
import { isWithinFence } from "../lib/geo";
import { checkInOutSchema, firstZodMessage } from "../lib/validations";
import { eq, and, isNull } from "drizzle-orm";

const router = Router();

/**
 * POST /api/attendance/check-in
 * Requires an assigned site and no currently open session. The fence
 * check is authoritative here — the client's own distance readout is
 * only for feedback.
 */
router.post("/", requireRole("student"), async (req, res, next) => {
  try {
    const me = req.appUser!;
    const parsed = checkInOutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const { lat, lng, accuracyMeters } = parsed.data;

    if (!me.siteId) {
      res.status(400).json({ error: "No practicum site is assigned to your account yet." });
      return;
    }
    const [site] = await db.select().from(sites).where(eq(sites.id, me.siteId)).limit(1);
    if (!site) {
      res.status(400).json({ error: "Your assigned site no longer exists." });
      return;
    }

    const [open] = await db
      .select()
      .from(attendance)
      .where(and(eq(attendance.studentId, me.id), isNull(attendance.checkOut)))
      .limit(1);

    if (open) {
      res.status(400).json({ error: "You already have an open session — check out first." });
      return;
    }

    const { distance, withinFence } = isWithinFence(lat, lng, site, accuracyMeters);
    const [record] = await db
      .insert(attendance)
      .values({
        studentId: me.id,
        siteId: site.id,
        checkIn: {
          at: new Date().toISOString(),
          lat,
          lng,
          accuracyMeters,
          withinFence,
          distanceFromSiteMeters: Math.round(distance),
        },
        flagged: !withinFence,
      })
      .returning();

    res.status(201).json({ attendance: formatDoc(record), withinFence, distance: Math.round(distance) });
  } catch (err) {
    next(err);
  }
});

export default router;
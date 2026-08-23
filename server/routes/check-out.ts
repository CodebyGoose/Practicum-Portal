import { Router } from "express";
import { requireRole } from "../middleware/auth";
import { db, attendance, sites, formatDoc } from "../db";
import { isWithinFence } from "../lib/geo";
import { checkInOutSchema, firstZodMessage } from "../lib/validations";
import { eq, and, isNull } from "drizzle-orm";

const router = Router();

/**
 * POST /api/attendance/check-out
 * Closes the student's open session, computes hours logged, and flags the
 * record if either leg fell outside the geofence.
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

    const [openRecord] = await db
      .select()
      .from(attendance)
      .where(and(eq(attendance.studentId, me.id), isNull(attendance.checkOut)))
      .limit(1);

    if (!openRecord) {
      res.status(400).json({ error: "No open session to check out of." });
      return;
    }

    const [site] = await db.select().from(sites).where(eq(sites.id, openRecord.siteId)).limit(1);
    if (!site) {
      res.status(400).json({ error: "Your site record is missing — contact your administrator." });
      return;
    }

    const { distance, withinFence } = isWithinFence(lat, lng, site, accuracyMeters);
    const now = new Date();
    const checkInTime = new Date(openRecord.checkIn.at).getTime();
    const hoursLogged = Math.round(((now.getTime() - checkInTime) / 3600000) * 100) / 100;

    const checkOutSnapshot = {
      at: now.toISOString(),
      lat,
      lng,
      accuracyMeters,
      withinFence,
      distanceFromSiteMeters: Math.round(distance),
    };

    const [updatedRecord] = await db
      .update(attendance)
      .set({
        checkOut: checkOutSnapshot,
        hoursLogged,
        flagged: openRecord.flagged || !withinFence,
        updatedAt: now,
      })
      .where(eq(attendance.id, openRecord.id))
      .returning();

    res.json({ attendance: formatDoc(updatedRecord), withinFence, distance: Math.round(distance) });
  } catch (err) {
    next(err);
  }
});

export default router;
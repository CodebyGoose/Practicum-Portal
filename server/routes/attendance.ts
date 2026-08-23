import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { db, attendance, sites, users, formatDoc, formatDocs } from "../db";
import { desc, eq, inArray, and, isNull } from "drizzle-orm";

const router = Router();

/**
 * GET /api/attendance
 *   - student: own records plus the assigned site and any open session
 *   - professor: their students' records
 *   - supervisor: students at their supervised sites
 *   - admin: everything
 * Supports ?limit= to trim the list (student page loads recent 30).
 */
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? "100"), 10) || 100, 1), 500);

    if (me.role === "student") {
      const [records, siteResults, openResults] = await Promise.all([
        db.select().from(attendance).where(eq(attendance.studentId, me.id)).orderBy(desc(attendance.createdAt)).limit(limit),
        me.siteId ? db.select().from(sites).where(eq(sites.id, me.siteId)).limit(1) : Promise.resolve([]),
        db.select().from(attendance).where(and(eq(attendance.studentId, me.id), isNull(attendance.checkOut))).limit(1),
      ]);

      const site = siteResults[0];
      const openSession = openResults[0];

      res.json({
        records: formatDocs(records),
        site: site ? { name: site.name, lat: site.lat, lng: site.lng, radiusMeters: site.radiusMeters } : null,
        openSession: openSession ? { checkIn: { at: openSession.checkIn.at } } : null,
      });
      return;
    }

    let targetStudentIds: string[] | null = null;

    if (me.role === "professor") {
      const students = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "student"), eq(users.professorId, me.id)));
      targetStudentIds = students.map((s) => s.id);
      if (targetStudentIds.length === 0) {
        res.json({ records: [] });
        return;
      }
    } else if (me.role === "supervisor") {
      const siteIds = me.supervisedSiteIds ?? [];
      if (siteIds.length === 0) {
        res.json({ records: [] });
        return;
      }
      const students = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "student"), inArray(users.siteId, siteIds)));
      targetStudentIds = students.map((s) => s.id);
      if (targetStudentIds.length === 0) {
        res.json({ records: [] });
        return;
      }
    }

    // Join attendance with user to populate studentId { name, email, _id }
    const baseQuery = db
      .select({
        attendance,
        studentName: users.name,
        studentEmail: users.email,
        studentId: users.id,
      })
      .from(attendance)
      .leftJoin(users, eq(attendance.studentId, users.id));

    const rows = targetStudentIds
      ? await baseQuery.where(inArray(attendance.studentId, targetStudentIds)).orderBy(desc(attendance.createdAt)).limit(limit)
      : await baseQuery.orderBy(desc(attendance.createdAt)).limit(limit);

    const formattedRecords = rows.map((row) => ({
      ...formatDoc(row.attendance),
      studentId: {
        _id: row.studentId,
        id: row.studentId,
        name: row.studentName,
        email: row.studentEmail,
      },
    }));

    res.json({ records: formattedRecords });
  } catch (err) {
    next(err);
  }
});

export default router;
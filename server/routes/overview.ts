import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { db, attendance, reports, sites, users } from "../db";
import { eq, and, count, sum, inArray, isNull, desc } from "drizzle-orm";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    let overview;

    switch (me.role) {
      case "admin": {
        const [profRes, studRes, siteRes, flagRes] = await Promise.all([
          db.select({ value: count() }).from(users).where(eq(users.role, "professor")),
          db.select({ value: count() }).from(users).where(eq(users.role, "student")),
          db.select({ value: count() }).from(sites),
          db.select({ value: count() }).from(attendance).where(eq(attendance.flagged, true)),
        ]);
        overview = {
          professors: profRes[0]?.value ?? 0,
          students: studRes[0]?.value ?? 0,
          sites: siteRes[0]?.value ?? 0,
          flagged: flagRes[0]?.value ?? 0,
        };
        break;
      }
      case "professor": {
        const myStudents = await db
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.role, "student"), eq(users.professorId, me.id)));
        const studentIds = myStudents.map((s) => s.id);

        let pendingReports = 0;
        let flaggedAttendance = 0;

        if (studentIds.length > 0) {
          const [repRes, attRes] = await Promise.all([
            db
              .select({ value: count() })
              .from(reports)
              .where(and(eq(reports.status, "pending"), inArray(reports.studentId, studentIds))),
            db
              .select({ value: count() })
              .from(attendance)
              .where(and(eq(attendance.flagged, true), inArray(attendance.studentId, studentIds))),
          ]);
          pendingReports = repRes[0]?.value ?? 0;
          flaggedAttendance = attRes[0]?.value ?? 0;
        }

        overview = {
          studentCount: studentIds.length,
          pendingReports,
          flaggedAttendance,
          canInviteStudents: me.canInviteStudents,
        };
        break;
      }
      case "student": {
        const [totalHoursRes, pendingRepRes, openSessionRes] = await Promise.all([
          db
            .select({ total: sum(attendance.hoursLogged) })
            .from(attendance)
            .where(eq(attendance.studentId, me.id)),
          db
            .select({ value: count() })
            .from(reports)
            .where(and(eq(reports.studentId, me.id), eq(reports.status, "pending"))),
          db
            .select()
            .from(attendance)
            .where(and(eq(attendance.studentId, me.id), isNull(attendance.checkOut)))
            .orderBy(desc(attendance.createdAt))
            .limit(1),
        ]);

        const openSession = openSessionRes[0];
        const rawHours = totalHoursRes[0]?.total;
        const totalHours = typeof rawHours === "string" ? parseFloat(rawHours) : Number(rawHours || 0);

        overview = {
          totalHours: Math.round(totalHours * 100) / 100,
          pendingReports: pendingRepRes[0]?.value ?? 0,
          openSession: openSession ? { checkIn: { at: openSession.checkIn.at } } : null,
          siteAssigned: !!me.siteId,
        };
        break;
      }
      case "supervisor": {
        const siteIds = me.supervisedSiteIds ?? [];
        if (siteIds.length === 0) {
          overview = { studentCount: 0, flagged: 0 };
          break;
        }

        const supervisedStudents = await db
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.role, "student"), inArray(users.siteId, siteIds)));
        const studentIds = supervisedStudents.map((s) => s.id);

        let flagged = 0;
        if (studentIds.length > 0) {
          const flagRes = await db
            .select({ value: count() })
            .from(attendance)
            .where(and(eq(attendance.flagged, true), inArray(attendance.studentId, studentIds)));
          flagged = flagRes[0]?.value ?? 0;
        }

        overview = { studentCount: studentIds.length, flagged };
        break;
      }
    }

    res.json({ overview });
  } catch (err) {
    next(err);
  }
});

export default router;